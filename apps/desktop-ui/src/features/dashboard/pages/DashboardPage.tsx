import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import Card from "../../../components/ui/card/Card";
import Button from "../../../components/ui/button/Button";
import StatCard from "../../../components/shared/statcard/StatCard";
import QuickActionCard from "../../../components/shared/quickactioncard/QuickActionCard";

import {
  getDashboardData,
  type DashboardData,
} from "../api/dashboardApi";

import {
  ShoppingBag,
  Wallet,
  AlertTriangle,
  IndianRupee,
  PackagePlus,
  Users,
  Truck,
  Package,
  BarChart3,
  Home,
  HandCoins,
} from "lucide-react";

function DashboardPage() {
  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const [dashboard,setDashboard] =
useState<DashboardData | null>(null);

const [loading,setLoading] =
useState(true);

useEffect(()=>{

  load();

},[]);

async function load(){

  try{

    setLoading(true);

    setDashboard(
      await getDashboardData()
    );

  }

  finally{

    setLoading(false);

  }

}

  const navigate = useNavigate();

  if (loading) {
  return (
    <div className="p-8 text-gray-500">
      Loading dashboard...
    </div>
  );
}

const hour = new Date().getHours();

let greeting = "Good Morning";

if (hour >= 12 && hour < 17) {

  greeting = "Good Afternoon";

}

else if (hour >= 17) {

  greeting = "Good Evening";

}

  return (
    <div className="space-y-8">

      {/* Header */}

      <div className="flex items-start justify-between">

        <div>

          <h1 className="text-4xl font-bold text-gray-900">
            {greeting}, SethJi 👋
          </h1>

          <p className="mt-2 text-lg text-gray-600">
            Welcome back to{" "}
            <span className="font-semibold">
              Chhaya Garments
            </span>
          </p>

          <p className="mt-1 text-sm text-gray-400">
            {today}
          </p>

        </div>

        <Button

        onClick={()=>navigate("/sales")}

        >

        + New Sale

        </Button>

      </div>

      {/* Summary Cards */}

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">

        <StatCard
          title="Today's Sales"
          subtitle="Aaj ki Bikri"
          value={`₹${dashboard?.summary.todaySales ?? 0}`}
          icon={ShoppingBag}
          iconBg="bg-green-100"
          iconColor="text-green-700"
        />

        <StatCard
          title="Today's Profit"
          subtitle="Aaj ki Kamai"
          value={`₹${dashboard?.summary.todayProfit ?? 0}`}
          icon={IndianRupee}
          iconBg="bg-emerald-100"
          iconColor="text-emerald-700"
        />

        <StatCard
          title="Cash in Shop"
          subtitle="Dukaan ka Cash"
          value={`₹${dashboard?.summary.cashBalance ?? 0}`}
          icon={Wallet}
          iconBg="bg-blue-100"
          iconColor="text-blue-700"
        />

        <StatCard
          title="Low Stock"
          subtitle="Kam Stock"
          value={`${dashboard?.summary.lowStockCount ?? 0}`}
          icon={AlertTriangle}
          iconBg="bg-amber-100"
          iconColor="text-amber-700"
        />

      </div>

      {/* Recent Sales + Low Stock */}

      <div className="grid gap-6 xl:grid-cols-2">

        <Card>

  <div className="flex items-center justify-between mb-4">

    <h2 className="text-lg font-semibold">

      Recent Sales

    </h2>

    <Button
      onClick={() => navigate("/sales/history")}
    >
      View All
    </Button>

  </div>

  {

    dashboard?.recentSales.length ? (

      <div className="overflow-x-auto rounded-xl border border-slate-100">
        <table className="kg-table kg-table-compact">
          <thead>
            <tr>
              <th>Customer</th>
              <th className="!text-center">Bill</th>
              <th className="!text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {dashboard.recentSales.map((sale) => (
              <tr key={sale.id}>
                <td className="font-medium text-slate-800">
                  {sale.customer_name || (
                    <span className="text-slate-400">Walk-in</span>
                  )}
                </td>
                <td className="text-center">
                  <span className="kg-id-badge">#{sale.id}</span>
                </td>
                <td className="text-right font-semibold text-emerald-700 tabular-nums">
                  ₹{Number(sale.grand_total || 0).toLocaleString("en-IN")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

    ) : (

      <p className="text-sm text-gray-400">

        No recent sales

      </p>

    )

  }

</Card>

        <Card>

  <div className="flex items-center justify-between mb-4">

    <h2 className="text-lg font-semibold">

      Low Stock Items

    </h2>

    <Button
      onClick={() => navigate("/inventory")}
    >
      View Inventory
    </Button>

  </div>

  {

    dashboard?.lowStock.length ? (

      <div className="overflow-x-auto rounded-xl border border-slate-100">
        <table className="kg-table kg-table-compact">
          <thead>
            <tr>
              <th>Item</th>
              <th className="!text-center">Brand</th>
              <th className="!text-right">Stock</th>
            </tr>
          </thead>
          <tbody>
            {dashboard.lowStock.map((item) => (
              <tr key={item.id}>
                <td className="font-medium text-slate-800">
                  {item.item_name}
                </td>
                <td className="text-center text-slate-500">
                  {item.brand || "—"}
                </td>
                <td className="text-right tabular-nums">
                  <span className="inline-flex items-center rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-inset ring-rose-200/80">
                    {item.stock} / {item.min_stock}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

    ) : (

      <p className="text-sm text-gray-400">

        No low stock items

      </p>

    )

  }

</Card>

      </div>

      {/* Quick Actions */}

      <Card>

        <h2 className="mb-5 text-lg font-semibold">
          Quick Actions
        </h2>

        <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-4">

          <QuickActionCard
            title="New Sale"
            subtitle="Nayi Sale"
            icon={ShoppingBag}
            onClick={() => navigate("/sales")}
          />
            
          <QuickActionCard
            title="New Purchase"
            subtitle="Nayi Purchase"
            icon={PackagePlus}
            onClick={() => navigate("/purchases")}
          />
            
          <QuickActionCard
            title="Inventory"
            subtitle="Maal"
            icon={Package}
            onClick={() => navigate("/inventory")}
          />
            
          <QuickActionCard
            title="Customers"
            subtitle="Grahak"
            icon={Users}
            onClick={() => navigate("/customers")}
          />
            
          <QuickActionCard
            title="Suppliers"
            subtitle="Supplier"
            icon={Truck}
            onClick={() => navigate("/suppliers")}
          />

          <QuickActionCard
            title="Self Consumption"
            subtitle="Ghar ka Use"
            icon={Home}
            onClick={() => navigate("/self-consumption")}
          />

          <QuickActionCard
            title="Udhari / Bakaya"
            subtitle="Udhar Khata"
            icon={HandCoins}
            onClick={() => navigate("/credit-accounts")}
          />
            
          <QuickActionCard
            title="Reports"
            subtitle="Business Report"
            icon={BarChart3}
            onClick={() => navigate("/reports")}
          />

        </div>

      </Card>

    </div>
  );
}

export default DashboardPage;