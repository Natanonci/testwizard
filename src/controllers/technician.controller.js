import prisma from "../config/prisma.js";

// คำนวณระดับความใกล้-ไกลจากพื้นที่และโซน
function getDistanceInfo(techLocation, targetLocation) {
  if (techLocation.id === targetLocation.id) {
    return {
      rank: 1,
      label: "ใกล้มาก (อยู่ในพื้นที่เดียวกัน)",
    };
  }
  if (techLocation.zone === targetLocation.zone) {
    return {
      rank: 2,
      label: `ใกล้ (อยู่ในโซน${targetLocation.zone}เดียวกัน)`,
    };
  }
  return {
    rank: 3,
    label: `ไกล (อยู่ต่างโซน: ${techLocation.zone})`,
  };
}

// 1. ค้นหาช่างทั้งหมดที่มีสกิลตรง พร้อมบอกระยะใกล้-ไกล และสถานะว่าง/ติดงาน
export async function findTechnicians(req, res) {
  try {
    const { location, skill } = req.method === "GET" ? req.query : req.body || {};

    if (!location || !skill) {
      return res.status(400).json({
        message: "กรุณาส่ง location และ skill ให้ครบ",
      });
    }

    // เช็กข้อมูลพื้นที่เป้าหมายก่อน เพื่อเอาโซนมาเทียบความใกล้-ไกล
    const targetLocation = await prisma.location.findUnique({
      where: { name: location },
    });

    if (!targetLocation) {
      return res.status(404).json({
        message: `ไม่พบพื้นที่ "${location}" ในระบบ`,
      });
    }

    // ดึงช่างทุกคนที่มีสกิลตรง (ไม่ตัดคนไม่ว่างหรือคนต่างพื้นที่ออก เพื่อให้เห็นภาพรวมครบ)
    const technicians = await prisma.technician.findMany({
      where: {
        technicianSkills: {
          some: {
            skill: { name: skill },
          },
        },
      },
      include: {
        location: true,
        technicianSkills: {
          include: { skill: true },
        },
        jobs: {
          where: {
            status: { in: ["Pending", "Assigned", "In_Progress"] },
          },
          select: {
            id: true,
            customerName: true,
            description: true,
            status: true,
          },
        },
      },
    });

    // แปลงข้อมูลพร้อมใส่ป้ายระยะทางและสถานะติดงาน/ว่างงาน
    const result = technicians
      .map((tech) => {
        const distance = getDistanceInfo(tech.location, targetLocation);
        const activeJobsCount = tech.jobs.length;
        const isBusy = activeJobsCount > 0;

        let workStatus = "ว่าง (พร้อมรับงานทันที)";
        if (!tech.available) {
          workStatus = "ไม่ว่าง (ปิดรับงาน)";
        } else if (isBusy) {
          workStatus = `เปิดรับงาน (ติดงานค้างอยู่ ${activeJobsCount} งาน)`;
        }

        return {
          id: tech.id,
          name: tech.name,
          phone: tech.phone,
          location: tech.location.name,
          zone: tech.location.zone,
          distanceRank: distance.rank,
          distanceText: distance.label,
          isAvailable: tech.available,
          isBusy,
          workStatus,
          activeJobsCount,
          currentJobs: tech.jobs,
          skills: tech.technicianSkills.map((ts) => ts.skill.name),
        };
      })
      .sort((a, b) => {
        // 1. คนที่เปิดรับงาน (available: true) ขึ้นก่อนคนไม่ว่าง
        if (a.isAvailable !== b.isAvailable) {
          return a.isAvailable ? -1 : 1;
        }
        // 2. เรียงจากใกล้สุดไปไกลสุด (rank 1 -> 2 -> 3)
        if (a.distanceRank !== b.distanceRank) {
          return a.distanceRank - b.distanceRank;
        }
        // 3. ถ้าระยะเท่ากัน เอาคนงานค้างน้อยสุด (0 งาน) ขึ้นก่อน
        return a.activeJobsCount - b.activeJobsCount;
      });

    // ช่างแนะนำคือคนแรกที่เปิดรับงานได้จริง
    const recommended = result.find((tech) => tech.isAvailable) || null;

    return res.status(200).json({
      searchTarget: {
        location: targetLocation.name,
        zone: targetLocation.zone,
        skill,
      },
      summary: {
        totalTechnicians: result.length,
        readyNow: result.filter((t) => t.isAvailable && !t.isBusy).length,
        busyWithActiveJobs: result.filter((t) => t.isAvailable && t.isBusy).length,
        unavailable: result.filter((t) => !t.isAvailable).length,
      },
      recommended,
      technicians: result,
    });
  } catch (error) {
    console.error("findTechnicians error:", error);
    return res.status(500).json({ message: "เกิดข้อผิดพลาดในระบบ" });
  }
}

// 2. จ่ายงานให้ช่างที่เลือก (อัปเดตตาราง Job)
export async function assignJob(req, res) {
  try {
    const { jobId, technicianId } = req.body || {};

    if (!jobId || !technicianId) {
      return res.status(400).json({
        message: "กรุณาส่ง jobId และ technicianId ให้ครบ",
      });
    }

    const updatedJob = await prisma.job.update({
      where: { id: Number(jobId) },
      data: {
        technicianId: Number(technicianId),
        status: "Assigned",
        assignedAt: new Date(),
      },
      include: {
        technician: { select: { id: true, name: true, phone: true } },
        location: { select: { name: true, zone: true } },
        skill: { select: { name: true } },
      },
    });

    return res.status(200).json({
      message: "จ่ายงานให้ช่างเรียบร้อยแล้ว",
      job: updatedJob,
    });
  } catch (error) {
    console.error("assignJob error:", error);
    return res.status(500).json({
      message: "ไม่สามารถจ่ายงานได้ (ตรวจสอบ jobId หรือ technicianId)",
    });
  }
}
