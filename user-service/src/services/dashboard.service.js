import axios from "axios";
import moment from "moment";

const { BOOKING_SERVICE_URL, FOREX_SERVICE_URL } = process.env;

/**
 * 🟢 DASHBOARD SUMMARY SERVICE
 * Fetches total bookings and active currencies.
 * Filters results based on `startDate` and `endDate`.
 */
export async function dashboardSummaryService(config, startDate, endDate) {
  try {
    const start = moment(startDate).startOf("day");
    const end = moment(endDate).endOf("day");

    console.log(`📅 Fetching bookings from ${start.toISOString()} to ${end.toISOString()}`);

    // Fetch all bookings
    const bookingRes = await axios.get(`${BOOKING_SERVICE_URL}/api/admin/bookings?limit=1000&page=1`, config);

    const allBookings = Array.isArray(bookingRes.data?.data?.data?.bookings)
      ? bookingRes.data.data.data.bookings
      : Array.isArray(bookingRes.data?.data?.bookings)
      ? bookingRes.data.data.bookings
      : [];

    // Filter bookings by date range
    const filteredBookings = allBookings.filter((b) => {
      const bookingDate = moment(b.date);
      return bookingDate.isBetween(start, end, null, "[]"); // inclusive
    });

    const totalBookings = filteredBookings.length;

    // Fetch active currencies
    const forexRes = await axios.get(`${FOREX_SERVICE_URL}/admin/exchange-rates/count`, config);
    const activeCurrencies = forexRes.data?.data?.activeCount || 0;

    return { totalBookings, activeCurrencies, bookings: filteredBookings };
  } catch (err) {
    console.error("🔥 Dashboard Summary Error:", err.message);
    return { totalBookings: 0, activeCurrencies: 0, bookings: [] };
  }
};

/**
 * 🟢 TOTAL PAYMENTS SERVICE
 * Fetches total payments collected within date range
 */
export async function totalPaymentsService(config, startDate, endDate) {
  try {
    const res = await axios.get(`${BOOKING_SERVICE_URL}/api/admin/bookings/payments-collected`, {
      ...config,
      params: { startDate, endDate },
    });
    return res.data?.data?.paymentsCollected || 0;
  } catch (err) {
    console.error("🔥 Total Payments Error:", err.message);
    return 0;
  }
}


/**
 * 🟢 ORDER SUMMARY SERVICE
 * Groups bookings by date and counts buy/sell orders
 */
export async function orderSummaryService(bookings) {
  try {
    const grouped = {};

    bookings.forEach((b) => {
      const date = moment(b.date).format("YYYY-MM-DD");
      if (!grouped[date]) grouped[date] = { buy: 0, sell: 0 };
      if (b.serviceType?.toLowerCase() === "buy") grouped[date].buy += 1;
      if (b.serviceType?.toLowerCase() === "sell") grouped[date].sell += 1;
    });

    const sortedDates = Object.keys(grouped).sort();
    const buyOrders = sortedDates.map((d) => grouped[d].buy);
    const sellOrders = sortedDates.map((d) => grouped[d].sell);

    return { dates: sortedDates, buyOrders, sellOrders };
  } catch (err) {
    console.error("🔥 Order Summary Error:", err.message);
    return { dates: [], buyOrders: [], sellOrders: [] };
  }
};

/**
 * 🟢 RECENT BOOKINGS SERVICE
 * Returns the 5 most recent bookings
 */
export async function recentBookingsService(bookings) {
  try {
    return bookings
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 5);
  } catch (err) {
    console.error("🔥 Recent Bookings Error:", err.message);
    return [];
  }
}
