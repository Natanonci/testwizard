import "dotenv/config";
import express from "express";
import technicianRoutes from "./routes/technicians.routes.js";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use("/api/technicians", technicianRoutes);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
