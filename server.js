// D:\WebX-Clinic-Management-Backend\backend\server.js
import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import mongoose from "mongoose";
import patientRoutes from "./routes/patientRoutes.js";
import doctorRoutes from "./routes/doctorRoutes.js";
import nurseRoutes from "./routes/nurseRoutes.js";
import appointmentRoutes from "./routes/appointmentRoutes.js";
import opnurseRoutes from "./routes/opnurseRoutes.js";
import opdoctorRoutes from "./routes/opdoctorRoutes.js"
import departmentRoutes from "./routes/departmentRoutes.js";
import designationRoutes from "./routes/designationRoutes.js";
import roleRoutes from "./routes/roleRoutes.js";
import wardRoutes from "./routes/wardRoutes.js";
import ipRecordRoutes from "./routes/ipRecordRoutes.js";
import stockRoutes from "./routes/stockRoutes.js";
import stockMasterRoutes from "./routes/stockMasterRoutes.js";
import nonBillStockRoutes from "./routes/nonBillStockRoutes.js";
import supplierRoutes from "./routes/supplierRoutes.js";
import purchaseRoutes from "./routes/purchaseRoutes.js";
import saleBillRoutes from "./routes/saleBillRoutes.js";
import purchaseOrderRoutes from "./routes/purchaseOrderRoutes.js";
import feeRoutes from "./routes/feeRoutes.js";

import roomRoutes from "./routes/roomRoutes.js";
import prescriptionRoutes from "./routes/prescriptionRoutes.js";
import labCatalogRoutes from "./routes/labCatalogRoutes.js";
import labRequestRoutes from "./routes/labRequestRoutes.js";
import scanRoutes from "./routes/scanRoutes.js";
import nurseDutyRoutes from "./routes/nurseDutyRoutes.js";
import staffRoutes from "./routes/staffRoutes.js";
import staffAttendanceRoutes from "./routes/staffAttendanceRoutes.js";
import staffPayrollRoutes from "./routes/staffPayrollRoutes.js";
import hrmDepartmentRoutes from "./routes/hrmDepartmentRoutes.js";
import hrmDesignationRoutes from "./routes/hrmDesignationRoutes.js";
import staffDutyRoutes from "./routes/staffDutyRoutes.js";
import nurseAttendanceRoutes from "./routes/nurseAttendanceRoutes.js";
import nursePayrollRoutes from "./routes/nursePayrollRoutes.js";
import doctorAttendanceRoutes from "./routes/doctorAttendanceRoutes.js";
import doctorPayrollRoutes from "./routes/doctorPayrollRoutes.js";
import expenseRoutes from "./routes/expenseRoutes.js";
import financeRoutes from "./routes/financeRoutes.js";
import ledgerRoutes from "./routes/ledgerRoutes.js";
import otRoutes from "./routes/otRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import otherStaffRoutes from "./routes/otherStaffRoutes.js";

dotenv.config();
const app = express();
const PORT = process.env.PORT || 5005;

app.use(cors());
app.use(express.json());
app.use("/uploads", express.static("uploads"));

// Request Logger
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  next();
});

const MONGO_URI = process.env.MONGO_URI;
const FALLBACK_URI = "mongodb://santhoshaslin_db_user:yemdBK6IJLHCIALv@ac-j8fgddm-shard-00-00.cldxjm4.mongodb.net:27017,ac-j8fgddm-shard-00-01.cldxjm4.mongodb.net:27017,ac-j8fgddm-shard-00-02.cldxjm4.mongodb.net:27017/Clinic?ssl=true&authSource=admin";

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log("MongoDB connected successfully via SRV to:", mongoose.connection.name);
  })
  .catch((err) => {
    console.error("MongoDB SRV connection failed, trying fallback...");
    mongoose.connect(FALLBACK_URI)
      .then(() => console.log("MongoDB connected successfully via Fallback to:", mongoose.connection.name))
      .catch(fallbackErr => {
        console.error("MongoDB Fallback also failed:");
        console.error(fallbackErr);
      });
  });

mongoose.connection.on('error', err => {
  console.error("MongoDB runtime connection error:", err);
});

app.get("/", (_req, res) => res.send("WebX Backend Running!"));
app.get("/api/test-check", (req, res) => res.json({ ok: true, message: "Backend is updated!" }));
app.use("/api/auth", authRoutes);
app.use("/api/patients", patientRoutes);
app.use("/api/doctors", doctorRoutes);
app.use("/api/nurses", nurseRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/opnurses", opnurseRoutes);
app.use("/api/opdoctor", opdoctorRoutes);
app.use("/api/departments", departmentRoutes);
app.use("/api/designations", designationRoutes);
app.use("/api/roles", roleRoutes);
app.use("/api/units", wardRoutes);
app.use("/api/ip-records", ipRecordRoutes);
app.use("/api/stocks", stockRoutes);
app.use("/api/stock-master", stockMasterRoutes);
app.use("/api/non-bill-stocks", nonBillStockRoutes);
app.use("/api/suppliers", supplierRoutes);
app.use("/api/purchases", purchaseRoutes);
app.use("/api/purchase-orders", purchaseOrderRoutes);
app.use("/api/sale-bills", saleBillRoutes);
app.use("/api/rooms", roomRoutes);
app.post("/api/allocate", (req, res) => res.redirect(307, "/api/rooms/allocate"));
app.post("/api/vacate", (req, res) => res.redirect(307, "/api/rooms/vacate"));
app.post("/api/status", (req, res) => res.redirect(307, "/api/rooms/status"));
app.post("/api/update-occupancy", (req, res) => res.redirect(307, "/api/rooms/update-occupancy"));

app.use("/api/prescriptions", prescriptionRoutes);

app.use("/api/lab-catalog", labCatalogRoutes);
app.use("/api/lab-requests", labRequestRoutes);
app.use("/api/scans", scanRoutes);
app.use("/api/nurse-duty", nurseDutyRoutes);
app.use("/api/hrm/staff", staffRoutes);
app.use("/api/hrm/attendance", staffAttendanceRoutes);
app.use("/api/hrm/payroll", staffPayrollRoutes);
app.use("/api/hrm-departments", hrmDepartmentRoutes);
app.use("/api/hrm-designations", hrmDesignationRoutes);
app.use("/api/staff-duty", staffDutyRoutes);
app.use("/api/hrm/nurse-attendance", nurseAttendanceRoutes);
app.use("/api/hrm/nurse-payroll", nursePayrollRoutes);
app.use("/api/hrm/doctor-attendance", doctorAttendanceRoutes);
app.use("/api/hrm/doctor-payroll", doctorPayrollRoutes);
app.use("/api/expenses", expenseRoutes);
app.use("/api/finance", financeRoutes);
app.use("/api/ledger", ledgerRoutes);
app.use("/api/ot", otRoutes);
app.use("/api/fees", feeRoutes);
app.use("/api/other-staff", otherStaffRoutes);

// Global Error Handler
app.use((err, req, res, next) => {
  console.error("Global Error Handler caught:", err);
  res.status(err.status || 500).json({
    message: err.message || "Internal Server Error",
    error: process.env.NODE_ENV === "development" ? err : {}
  });
});

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
