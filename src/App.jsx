import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import Layout from "./components/Layout";
import ScrollToTop from "./components/ScrollToTop";

import Dashboard from "./pages/Dashboard/Dashboard.jsx";
import OPDoctorDashboard from "./pages/Dashboard/OPDoctorDashboard.jsx";
import OPNurseDashboard from "./pages/Dashboard/OPNurseDashboard.jsx";
import LabDashboard from "./pages/Dashboard/LabDashboard.jsx";

import Patients from "./pages/Patients/Patients.jsx";
import AddPatient from "./pages/Patients/AddPatient.jsx";
import ViewPatient from "./pages/Patients/ViewPatient";

import Doctors from "./pages/Doctors/Doctors.jsx";
import AddDoctor from "./pages/Doctors/AddDoctor.jsx";
import ViewDoctor from "./pages/Doctors/ViewDoctor.jsx";

import Appointments from "./pages/Appointments/Appointments.jsx";
import AddAppointment from "./pages/Appointments/AddAppointment.jsx";
import EditAppointment from "./pages/Appointments/EditAppointment.jsx";
import Nurses from "./pages/Nurses/Nurses.jsx";
import Addnurse from "./pages/Nurses/AddNurse.jsx";
import ViewNurse from "./pages/Nurses/ViewNurse.jsx";
import Role from "./pages/Role/Role.jsx";
import AddRole from "./pages/Role/AddRole.jsx";
import RolePermissions from "./pages/Role/RolePermissions.jsx";
import OtherStaffList from "./pages/OtherStaff/OtherStaffList.jsx";
import AddOtherStaff from "./pages/OtherStaff/AddOtherStaff.jsx";





import OPNurse from "./pages/OPNurse/OPNurse.jsx";
import AddOPNurse from "./pages/OPNurse/AddOPNurse.jsx";
import ViewOPNurse from "./pages/OPNurse/ViewOPNurse.jsx";

import OPDoctor from "./pages/OPDoctor/OPDoctor.jsx";
import ViewOPDoctor from "./pages/OPDoctor/ViewOPDoctor.jsx";
import VisitReport from "./pages/OPDoctor/VisitReport";

import PharmacyStocks from "./pharmacy/Stocks/stocks.jsx";
import AddStock from "./pharmacy/Stocks/AddStock.jsx";
import ViewStock from "./pharmacy/Stocks/ViewStock";

import NonBillStocks from "./pharmacy/Non-BillStocks/NonBillStocks";
import AddNonBillStock from "./pharmacy/Non-BillStocks/AddNonBillStock";
import ViewNonBillStock from "./pharmacy/Non-BillStocks/ViewNonBillStock";

import Suppliers from "./pharmacy/Suppliers/Suppliers";
import AddSupplier from "./pharmacy/Suppliers/AddSupplier";

import Purchase from "./pharmacy/Purchase/Purchase";
import AddPurchase from "./pharmacy/Purchase/AddPurchase";
import ViewPurchase from "./pharmacy/Purchase/ViewPurchase";




import Prescriptions from "./pharmacy/Prescriptions/Prescriptions.jsx";
import SalesBill from "./pharmacy/SalesBill/SalesBill.jsx";
import ExpiryList from "./pharmacy/ExpiryList/ExpiryList.jsx";
import LowStocks from "./pharmacy/Low-Stocks/Low Stocks.jsx";
import GRN from "./pharmacy/GRN/GRN.jsx";
import AddGRN from "./pharmacy/GRN/AddGRN.jsx";
import ViewGRN from "./pharmacy/GRN/ViewGRN.jsx";
import PurchaseOrder from "./pharmacy/PurchaseOrder/PurchaseOrder.jsx";
import AddPurchaseOrder from "./pharmacy/PurchaseOrder/AddPurchaseOrder.jsx";
import ViewPurchaseOrder from "./pharmacy/PurchaseOrder/ViewPurchaseOrder.jsx";
import Login from "./pages/Login/Login.jsx";
import Lab from "./pages/Lab/Lab.jsx";
// import LabBilling from "./pages/Lab/Lab Billing.jsx";

import Department from "./Setting/Department/Department.jsx";
import Designation from "./Setting/Designation/Designation.jsx";

import Fees from "./Setting/Fees/Fees.jsx";
import Billing from "./pages/Billing/Billing.jsx";


// Ledger Imports
import LedgerMaster from "./pages/Ledger/LedgerMaster.jsx";
import Cashonhand from "./pages/Ledger/Cashonhand.jsx";
import Bankbook from "./pages/Ledger/Bankbook.jsx";
import Receipt from "./pages/Ledger/Receipt.jsx";
import Payment from "./pages/Ledger/Payment.jsx";
import Contra from "./pages/Ledger/Contra.jsx";
import PatientBalances from "./pages/Ledger/PatientBalances.jsx";
import SupplierBalances from "./pages/Ledger/SupplierBalances.jsx";
import ViewSupplierBalance from "./pages/Ledger/ViewSupplierBalance.jsx";
import TrialBalance from "./pages/Reports/TrialBalance.jsx";
import ReceiptPaymentReport from "./pages/Reports/ReceiptPaymentReport.jsx";
import ReceiptReport from "./pages/Reports/ReceiptReport.jsx";
import PaymentReport from "./pages/Reports/PaymentReport.jsx";
import IncomeExpenditureReport from "./pages/Reports/IncomeExpenditureReport.jsx";
import DepreciationReport from "./pages/Reports/DepreciationReport.jsx";
import BalanceSheet from "./pages/Reports/BalanceSheet.jsx";
import ProductReport from "./pages/Reports/ProductReport.jsx";
import SalesReport from "./pages/Reports/SalesReport.jsx";
import PurchaseReport from "./pages/Reports/PurchaseReport.jsx";
import SupplierReport from "./pages/Reports/SupplierReport.jsx";
import LedgerReport from "./pages/Reports/LedgerReport.jsx";

// IP Management Imports
import Rooms from "./pages/Room Booking/Rooms.jsx";
import IPAdmissions from "./pages/Room Booking/IPAdmissions.jsx";
import DischargeSummary from "./pages/Room Booking/DischargeSummary";

import ProtectedRoute from "./components/ProtectedRoute.jsx";
import { RoleProvider, useRole } from "./components/RoleContext";

function AppContent() {
  const { isLoggedIn } = useRole();

  if (!isLoggedIn) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/dashboard/doctor" element={<OPDoctorDashboard />} />
        <Route path="/dashboard/nurse" element={<OPNurseDashboard />} />
        <Route path="/dashboard/lab" element={<LabDashboard />} />

        {/* Example of Protected Routes */}
        <Route element={<ProtectedRoute allowedRoles={["Admin"]} />}>
          <Route path="/role" element={<Role />} />
          <Route path="/role/new" element={<AddRole />} />
          <Route path="/role/edit/:id" element={<AddRole />} />
          <Route path="/role/permissions" element={<RolePermissions />} />
        </Route>



        <Route path="/Appointments" element={<Appointments />} />
        <Route path="/Appointments/new" element={<AddAppointment />} />
        <Route path="/Appointments/:id/edit" element={<EditAppointment />} />
        
        <Route path="/patients" element={<Patients />} />
        <Route path="/patients/new" element={<AddPatient />} />
        <Route path="/patients/:id" element={<ViewPatient />} />
        <Route path="/patients/:id/edit" element={<AddPatient />} />


        <Route path="/Doctors" element={<Doctors />} />
        <Route path="/Doctors/new" element={<AddDoctor />} />
        <Route path="/Doctors/:id" element={<ViewDoctor />} />
        <Route path="/Doctors/:id/edit" element={<AddDoctor />} />


        <Route path="/nurses" element={<Nurses />} />
        <Route path="/nurses/new" element={<Addnurse />} />
        <Route path="/nurses/:id" element={<ViewNurse />} />
        <Route path="/nurses/:id/edit" element={<Addnurse />} />
        <Route path="/other-staff" element={<OtherStaffList />} />
        <Route path="/other-staff/add" element={<AddOtherStaff />} />
        <Route path="/other-staff/edit/:id" element={<AddOtherStaff />} />
        <Route path="/setting/department" element={<Department />} />
        <Route path="/setting/designation" element={<Designation />} />

        <Route path="/setting/fees" element={<Fees />} />




        <Route path="/opnurse" element={<OPNurse />} />
        <Route path="/opnurse/new" element={<AddOPNurse />} />
        <Route path="/opnurse/:id" element={<ViewOPNurse />} />

        <Route path="/opdoctor" element={<OPDoctor />} />
        <Route path="/opdoctor/:id" element={<ViewOPDoctor />} />
        <Route path="/opdoctor/report/:appointmentId" element={<VisitReport />} />

        <Route path="/pharmacy/stocks" element={<PharmacyStocks />} />
        <Route path="/pharmacy/stocks/add" element={<AddStock />} />
        <Route path="/pharmacy/stocks/edit/:id" element={<AddStock />} />
        <Route path="/pharmacy/stocks/:id" element={<ViewStock />} />

        <Route path="/pharmacy/non-bill-stocks" element={<NonBillStocks />} />
        <Route path="/pharmacy/non-bill-stocks/add" element={<AddNonBillStock />} />
        <Route path="/pharmacy/non-bill-stocks/edit/:id" element={<AddNonBillStock />} />
        <Route path="/pharmacy/non-bill-stocks/view/:id" element={<ViewNonBillStock />} />

        <Route path="/pharmacy/suppliers" element={<Suppliers />} />
        <Route path="/pharmacy/suppliers/add" element={<AddSupplier />} />
        <Route path="/pharmacy/suppliers/edit/:id" element={<AddSupplier />} />

        <Route path="/pharmacy/purchase" element={<Purchase />} />
        <Route path="/pharmacy/purchase/add" element={<AddPurchase />} />
        <Route path="/pharmacy/purchase/edit/:id" element={<AddPurchase />} />
        <Route path="/pharmacy/purchase/:id" element={<ViewPurchase />} />


        <Route path="/billing" element={<Billing />} />
        


        {/* Pharmacy Routes */}
        <Route path="/pharmacy/prescriptions" element={<Prescriptions />} />
        <Route path="/pharmacy/sales-bill" element={<SalesBill />} />
        <Route path="/pharmacy/expiry-list" element={<ExpiryList />} />
        <Route path="/pharmacy/low-stocks" element={<LowStocks />} />
        <Route path="/pharmacy/grn" element={<GRN />} />
        <Route path="/pharmacy/grn/add" element={<AddGRN />} />
        <Route path="/pharmacy/grn/edit/:id" element={<AddGRN />} />
        <Route path="/pharmacy/grn/:id" element={<ViewGRN />} />

        <Route path="/pharmacy/purchase-order" element={<PurchaseOrder />} />
        <Route path="/pharmacy/purchase-order/add" element={<AddPurchaseOrder />} />
        <Route path="/pharmacy/purchase-order/edit/:id" element={<AddPurchaseOrder />} />
        <Route path="/pharmacy/purchase-order/:id" element={<ViewPurchaseOrder />} />

        {/* Lab Routes */}
        <Route path="/lab" element={<Navigate to="/lab/requests" replace />} />
        <Route path="/lab/requests" element={<Lab tab="requests" />} />
        <Route path="/lab/history" element={<Lab tab="results" />} />
        <Route path="/lab/catalog" element={<Lab tab="catalog" />} />
        <Route path="/lab/groups" element={<Lab tab="groups" />} />
        {/* <Route path="/lab/billing" element={<LabBilling />} /> */}


        {/* Ledger Routes */}
        <Route path="/ledger/master" element={<LedgerMaster />} />
        <Route path="/ledger/petty-cash" element={<Cashonhand />} />
        <Route path="/ledger/bankbook" element={<Bankbook />} />
        <Route path="/ledger/receipt" element={<Receipt />} />
        <Route path="/ledger/payment" element={<Payment />} />
        <Route path="/ledger/contra" element={<Contra />} />
        <Route path="/ledger/patient-balances" element={<PatientBalances />} />
        <Route path="/ledger/supplier-balances" element={<SupplierBalances />} />
        <Route path="/ledger/supplier-balances/view/:id" element={<ViewSupplierBalance />} />
        <Route path="/reports/trial-balance" element={<TrialBalance />} />
        <Route path="/reports/receipt-report" element={<ReceiptReport />} />
        <Route path="/reports/payment-report" element={<PaymentReport />} />
        <Route path="/reports/receipt-payment" element={<ReceiptPaymentReport />} />
        <Route path="/reports/income-expenditure" element={<IncomeExpenditureReport />} />
        <Route path="/reports/depreciation" element={<DepreciationReport />} />
        <Route path="/reports/balance-sheet" element={<BalanceSheet />} />
        <Route path="/reports/product-report" element={<ProductReport />} />
        <Route path="/reports/sales-report" element={<SalesReport />} />
        <Route path="/reports/purchase-report" element={<PurchaseReport />} />
        <Route path="/reports/supplier-report" element={<SupplierReport />} />
        <Route path="/reports/ledger-report" element={<LedgerReport />} />

        {/* IP Management Routes */}
        <Route path="/ip/rooms" element={<Rooms />} />
        <Route path="/ip/admissions" element={<IPAdmissions />} />
        <Route path="/ip/discharge/:id" element={<DischargeSummary />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}

function App() {
  return (
    <RoleProvider>
      <ScrollToTop />
      <AppContent />
    </RoleProvider>
  );
}

export default App;
