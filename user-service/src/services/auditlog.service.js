import { AuditLog, User } from "../db/index.js";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc.js";
import timezone from "dayjs/plugin/timezone.js";
dayjs.extend(utc);
dayjs.extend(timezone);

export const getAuditLogs = async ({ page = 1, limit = 10 }) => {
  const offset = (page - 1) * limit;

  const { count, rows: logs } = await AuditLog.findAndCountAll({
    attributes: ['id', 'userId', 'activity', 'logged_at'],
    order: [['logged_at', 'DESC']],
    include: [
      {
        model: User,
        as: 'user',
        attributes: ['fullName', 'role'],
      },
    ],
    limit,
    offset,
  });

  const formattedLogs = logs.map(log => {
    // Convert UTC to IST (Asia/Kolkata)
    const loggedAtIST = dayjs(log.logged_at).tz("Asia/Kolkata");

    return {
      date: loggedAtIST.format("MMM DD, YYYY"),
      time: loggedAtIST.format("hh:mm A"),
      userName: log.user?.fullName || "Unknown",
      userType: log.user?.role || "Unknown",
      activity: log.activity,
    };
  });

  return {
    logs: formattedLogs,
    pagination: {
      total: count,
      page,
      limit,
      totalPages: Math.ceil(count / limit),
    },
  };
};
