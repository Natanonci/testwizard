import prisma from "../src/config/prisma.js";

async function main() {
  // 1. ล้างข้อมูลเก่าตามลำดับ Foreign Key เพื่อรันซ้ำได้โดยไม่ติด Error
  await prisma.job.deleteMany();
  await prisma.technicianSkill.deleteMany();
  await prisma.technician.deleteMany();
  await prisma.skill.deleteMany();
  await prisma.location.deleteMany();

  // 2. สร้างข้อมูลพื้นที่ (Location)
  const locSuvarnabhumi = await prisma.location.create({
    data: { name: "สุวรรณภูมิ", zone: "สมุทรปราการ" },
  });
  const locBangPhli = await prisma.location.create({
    data: { name: "บางพลี", zone: "สมุทรปราการ" },
  });
  const locLatKrabang = await prisma.location.create({
    data: { name: "ลาดกระบัง", zone: "กรุงเทพตะวันออก" },
  });
  const locDonMueang = await prisma.location.create({
    data: { name: "ดอนเมือง", zone: "กรุงเทพเหนือ" },
  });

  // 3. สร้างข้อมูลทักษะ (Skill)
  const skillInstallAC = await prisma.skill.create({
    data: {
      name: "ติดตั้งแอร์",
      description: "ติดตั้งเครื่องปรับอากาศใหม่ เดินท่อน้ำยา และทดสอบระบบ",
    },
  });
  const skillRepairAC = await prisma.skill.create({
    data: {
      name: "ซ่อมแอร์",
      description: "ตรวจเช็กและซ่อมแซมอาการเสียของเครื่องปรับอากาศ",
    },
  });
  const skillCleanAC = await prisma.skill.create({
    data: {
      name: "ล้างแอร์",
      description: "ล้างทำความสะอาดเครื่องปรับอากาศและตรวจเช็กน้ำยา",
    },
  });
  const skillElectric = await prisma.skill.create({
    data: {
      name: "เดินระบบไฟฟ้า",
      description: "ติดตั้งและซ่อมแซมระบบไฟฟ้าภายในอาคาร",
    },
  });

  // 4. สร้างข้อมูลช่าง (Technician) พร้อมผูก Location และ TechnicianSkill
  // เคส 1: อยู่สุวรรณภูมิ + ว่าง + ติดตั้งแอร์ได้ + งานค้าง 0 งาน (ควรได้งานนี้เป็นคนแรก)
  const techWichai = await prisma.technician.create({
    data: {
      name: "ช่างวิชัย เย็นฉ่ำ",
      phone: "081-234-5678",
      available: true,
      locationId: locSuvarnabhumi.id,
      technicianSkills: {
        create: [
          { skillId: skillInstallAC.id },
          { skillId: skillRepairAC.id },
        ],
      },
    },
  });

  // เคส 2: อยู่สุวรรณภูมิ + ว่าง + ติดตั้งแอร์ได้ + มีงานค้าง 1 งาน (In_Progress)
  const techSomchai = await prisma.technician.create({
    data: {
      name: "ช่างสมชาย ใจดี",
      phone: "089-111-2233",
      available: true,
      locationId: locSuvarnabhumi.id,
      technicianSkills: {
        create: [
          { skillId: skillInstallAC.id },
          { skillId: skillCleanAC.id },
        ],
      },
    },
  });

  // เคส 3: อยู่บางพลี (โซนสมุทรปราการเดียวกัน) + ว่าง + ติดตั้งแอร์ได้
  const techKittipong = await prisma.technician.create({
    data: {
      name: "ช่างกิตติพงษ์ ช่างใหญ่",
      phone: "086-555-8899",
      available: true,
      locationId: locBangPhli.id,
      technicianSkills: {
        create: [
          { skillId: skillInstallAC.id },
          { skillId: skillRepairAC.id },
          { skillId: skillCleanAC.id },
        ],
      },
    },
  });

  // เคส 4: อยู่สุวรรณภูมิ + ว่าง แต่ไม่มีสกิลติดตั้งแอร์ (ต้องถูกกรองออก)
  await prisma.technician.create({
    data: {
      name: "ช่างเอกชัย สายไฟ",
      phone: "082-333-4455",
      available: true,
      locationId: locSuvarnabhumi.id,
      technicianSkills: {
        create: [{ skillId: skillElectric.id }],
      },
    },
  });

  // เคส 5: อยู่สุวรรณภูมิ + ติดตั้งแอร์ได้ แต่ไม่ว่าง (available = false)
  await prisma.technician.create({
    data: {
      name: "ช่างณัฐพล แอร์โปร",
      phone: "084-777-9900",
      available: false,
      locationId: locSuvarnabhumi.id,
      technicianSkills: {
        create: [{ skillId: skillInstallAC.id }],
      },
    },
  });

  // เคส 6: อยู่ดอนเมือง (คนละพื้นที่/โซน) + ว่าง + ติดตั้งแอร์ได้
  await prisma.technician.create({
    data: {
      name: "ช่างประเสริฐ ดอนเมือง",
      phone: "085-999-0011",
      available: true,
      locationId: locDonMueang.id,
      technicianSkills: {
        create: [{ skillId: skillInstallAC.id }],
      },
    },
  });

  // เคส 7: อยู่ลาดกระบัง (ใกล้สุวรรณภูมิ) + ว่าง + ติดตั้งแอร์ได้
  await prisma.technician.create({
    data: {
      name: "ช่างสุรชัย ลาดกระบัง",
      phone: "083-444-6677",
      available: true,
      locationId: locLatKrabang.id,
      technicianSkills: {
        create: [{ skillId: skillInstallAC.id }],
      },
    },
  });

  // 5. สร้างข้อมูลงานตัวอย่าง (Job)
  // งานที่กำลังทำอยู่ของช่างสมชาย
  await prisma.job.create({
    data: {
      customerName: "สำนักงานอาคารผู้โดยสาร สุวรรณภูมิ",
      description: "ล้างแอร์ห้องควบคุมชั้น 3 จำนวน 2 เครื่อง",
      status: "In_Progress",
      assignedAt: new Date(),
      skillId: skillCleanAC.id,
      locationId: locSuvarnabhumi.id,
      technicianId: techSomchai.id,
    },
  });

  // งานใหม่ที่รอจ่ายช่าง: ติดตั้งแอร์ที่สุวรรณภูมิ (status: Pending)
  const pendingJob = await prisma.job.create({
    data: {
      customerName: "คุณนภัสสร (ร้านกาแฟ Concourse C)",
      description: "ติดตั้งแอร์ Inverter 24,000 BTU ที่สนามบินสุวรรณภูมิ",
      status: "Pending",
      skillId: skillInstallAC.id,
      locationId: locSuvarnabhumi.id,
    },
  });

  console.log("Seed ข้อมูลเรียบร้อยแล้ว!");
  console.log("ข้อมูล ID สำหรับเอาไปยิงใน Postman:");
  console.log({
    locationSuvarnabhumiId: locSuvarnabhumi.id,
    skillInstallACId: skillInstallAC.id,
    pendingJobId: pendingJob.id,
    technicians: {
      wichaiId: techWichai.id,
      somchaiId: techSomchai.id,
      kittipongId: techKittipong.id,
    },
  });
}

main()
  .catch((error) => {
    console.error("Seed Error:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
