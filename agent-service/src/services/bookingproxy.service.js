// agent-service/services/bookingProxy.service.js
import axios from "axios";

const bookingServiceUrl = process.env.BOOKING_SERVICE_URL;

class BookingProxyService {
  async getBookingDetails(bookingRef, token) {
    try {
      const response = await axios.get(
        `${bookingServiceUrl}/api/bookings/${bookingRef}/details`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      return response.data;
    } catch (err) {
      throw new Error(err.response?.data?.message || "Error fetching booking details");
    }
  }
  async getAgentBookings(agentId, token, queryParams = {}) {
    try {
      const response = await axios.get(`${bookingServiceUrl}/api/all/agent/bookings`, {
        headers: { Authorization: `Bearer ${token}` },
        params: queryParams
      });
      return response.data;
    } catch (err) {
      throw new Error(err.response?.data?.message || "Error fetching bookings from booking service");
    }
  }
}

export default new BookingProxyService();
