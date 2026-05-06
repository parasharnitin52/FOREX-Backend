import axios from "axios";
import { exportToCSV } from "../utils/csvexporter.js";

const bookingServiceUrl = process.env.BOOKING_SERVICE_URL;

class PaymentDashboardService {
    async getAgentDashboard(agentId, query,token) {
        const url = `${bookingServiceUrl}/api/payment-dashboard/${agentId}`;
        try {
            const response = await axios.get(url, { params: query,headers: { Authorization: token} });
            return response.data.data; // forward only the 'data' from Booking Service
        } catch (err) {
            console.error("Error calling Booking Service:", err.message);
            throw err;
        }
    }

    async exportAgentDashboard(agentId, query,token) {
        // ✅ fetch all transactions (ignoring pagination)
        const dashboard = await this.getAgentDashboard(agentId, { ...query, page: null, limit: null },token);
        //console.log("Fetched dashboard for CSV:", dashboard);
        const transactions = dashboard?.data?.transactions?.rows || [];
        //console.log("Transactions count:", transactions.length);

        const fields = [
            "transactionId",
            "bookingRef",
            "customerName",
            "product",
            "currencyTo",
            "agentMargin",
            "agentEarning",
            "amount",
            "paymentMethod",
            "paymentCreatedAt"
        ];

        return exportToCSV(transactions, fields);
    }
}

export default new PaymentDashboardService();



// import axios from "axios";

// const BOOKING_SERVICE_BASE_URL =  "http://localhost:8082/api/payment/dashboard";

// class AgentDashboardService {
//   async getEarningsSummary(agentId) {
//     const { data } = await axios.get(`${BOOKING_SERVICE_BASE_URL}/agent/${agentId}/summary`);
//     return data.data;
//   }

//   async getTransactions(agentId, page = 1, limit = 20, product) {
//     const { data } = await axios.get(`${BOOKING_SERVICE_BASE_URL}/agent/${agentId}/transactions`, {
//       params: { page, limit, product }
//     });
//     return data.data;
//   }

//   async getPayouts(agentId, page = 1, limit = 20) {
//     const { data } = await axios.get(`${BOOKING_SERVICE_BASE_URL}/agent/${agentId}/payouts`, {
//       params: { page, limit }
//     });
//     return data.data;
//   }
// }

// export default new AgentDashboardService();
