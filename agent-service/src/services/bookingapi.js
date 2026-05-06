import axios from "axios";
import { toISOWithOffset } from "../utils/datehelper.js";
import { Agent } from "../config/db.js";

const BOOKING_SERVICE_URL = process.env.BOOKING_SERVICE_URL || "http://localhost:8082/api/bookings/agent";


export const fetchBookings = async (agentId, startDate, endDate, token) => {
  try {
    const params = { agentId, page: 1, limit: 1000 };
    if (startDate && endDate) {
      params.startDate = startDate;
      params.endDate = endDate;
    }

    // ✅ Use correct endpoint
    const response = await axios.get(`${BOOKING_SERVICE_URL}/api/all/agent/bookings`, {
      params,
      headers: { Authorization: `Bearer ${token}` },
    });

    // ✅ Correct path to bookings array
    const allBookings =
      response.data?.data?.data?.bookings ||
      response.data?.data?.bookings ||
      response.data?.bookings ||
      [];

    console.log(`📦 Total bookings fetched from service: ${allBookings.length}`);

    return {
      count: allBookings.length,
      rows: allBookings,
    };
  } catch (error) {
    console.error("❌ Error fetching bookings:", error.response?.data || error.message);
    throw new Error("Failed to fetch bookings from Booking Service");
  }
};


export async function getAllAgents() {
  // Fetch all fields, newest first
  return await Agent.findAll({
    order: [['createdAt', 'DESC']],
    attributes: ["id", "agentType", "userId", "office_address", "pan", "pincode", "state", "verification_status","agtid", "createdAt", "updatedAt", "gstin" ],
  });
}

// export const fetchBookings = async (startDate, endDate, token) => {
//   try {
//     const url = `${BOOKING_SERVICE_URL}/api/bookings`;

//     const params = {};
//     if (startDate) params.startDate = new Date(startDate).toISOString().split("T")[0]; // ✅ strip time
//     if (endDate) params.endDate = new Date(endDate).toISOString().split("T")[0];       // ✅ strip time

//     console.log("👉 Fetching bookings from:", url, "with params:", params);

//     const response = await axios.get(url, {
//       params,
//       headers: {
//         Authorization: `Bearer ${token}`,
//       },
//     });

//     const rows = response.data?.data?.rows || [];
//     console.log(`✅ ${rows.length} bookings fetched from service`);
//     return rows;
//   } catch (error) {
//     console.error(
//       "❌ Error fetching bookings:",
//       error.response?.status,
//       error.response?.data || error.message
//     );
//     throw new Error("Failed to fetch bookings from Booking Service");
//   }
// };



// import axios from "axios";

// const BOOKING_SERVICE_URL = process.env.BOOKING_SERVICE_URL || "http://localhost:8082";

// // Fetch bookings with date filter
// export const fetchBookings = async (startDate, endDate, token) => {
//   try {
//     const url = `${BOOKING_SERVICE_URL}/api/bookings`;

//     // Only include params if they are defined
//     const params = {};
//     if (startDate) params.startDate = startDate;
//     if (endDate) params.endDate = endDate;

//     console.log("👉 Fetching bookings from:", url, "with params:", params);

//     const response = await axios.get(url, {
//       params,
//       headers: {
//         Authorization: `Bearer ${token}`
//       }
//     });
//     console.log("Bookings fetched from service:", response.data);

//     let rows = response.data?.data?.rows || [];

//     // Mock data if DB is empty
//     // if (rows.length === 0) {
//     //   rows = [
//     //     {
//     //       bookingId: "BK001",
//     //       customerName: "Rahul Sharma",
//     //       mobile: "9876543210",
//     //       product: "Currency Note",
//     //       forexAmount: 5000,
//     //       amount: 50000,
//     //       rate: 83.5,
//     //       serviceType: "Buy",
//     //       date: "2024-02-20",
//     //       status: "Confirmed",
//     //       commissionRate: 3.5
//     //     },
//     //     {
//     //       bookingId: "BK002",
//     //       customerName: "Priya Patel",
//     //       mobile: "9988776655",
//     //       product: "Currency Note",
//     //       forexAmount: 3000,
//     //       amount: 25000,
//     //       rate: 82.1,
//     //       serviceType: "Sell",
//     //       date: "2025-01-21",
//     //       status: "Pending",
//     //       commissionRate: 2.5
//     //     }
//     //   ];
//     // }
//     return rows;
//   } catch (error) {
//     console.error(
//       "❌ Error fetching bookings:",
//       error.response?.status,
//       error.response?.data || error.message
//     );
//     throw new Error("Failed to fetch bookings from Booking Service");
//   }
// };



// import axios from "axios";

// const BOOKING_SERVICE_URL = process.env.BOOKING_SERVICE_URL || "http://localhost:8082";

// // Fetch bookings with date filter
// export const fetchBookings = async (startDate, endDate,token) => {
//   try {
//     const response = await axios.get(`${BOOKING_SERVICE_URL}/api/bookings`, {
//       params: { startDate, endDate },
//       headers: {
//         Authorization: `Bearer ${token}`
//       }
//     });
//     // return response.data?.data?.rows || [];
//     let rows = response.data?.data?.rows || [];

//     // 👇 Mock data if DB is empty (for testing dashboard only)
//     if (rows.length === 0) {
//       rows = [
//         {
//           bookingId: "BK001",
//           customerName: "Rahul Sharma",
//           mobile: "9876543210",
//           product: "Currency Note",
//           forexAmount: 5000,
//           amount: 50000,
//           rate: 83.5,
//           serviceType: "Buy",
//           date: "2024-02-20",
//           status: "Confirmed",
//           commissionRate: 3.5
//         },
//         {
//           bookingId: "BK002",
//           customerName: "Priya Patel",
//           mobile: "9988776655",
//           product: "Currency Note",
//           forexAmount: 3000,
//           amount: 25000,
//           rate: 82.1,
//           serviceType: "Sell",
//           date: "2025-01-21",
//           status: "Pending",
//           commissionRate: 2.5
//         }
//       ];
//     }

//     return rows;
//   } catch (error) {
//     console.error("Error fetching bookings:", error.message);
//     throw new Error("Failed to fetch bookings from Booking Service");
//   }
// };
