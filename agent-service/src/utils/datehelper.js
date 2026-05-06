// // utils/dateHelpers.js

// /**
//  * Converts local start/end dates to ISO strings with timezone (Z)
//  */
// export function toISOWithOffset(start, end) {
//   // start of day
//   start.setHours(0, 0, 0, 0);
//   // end of day
//   end.setHours(23, 59, 59, 999);

//   return {
//     startWithOffset: start.toISOString(), // e.g., '2024-12-31T18:30:00.000Z'
//     endWithOffset: end.toISOString(),     // e.g., '2025-09-24T18:29:59.999Z'
//   };
// }

// /**
//  * Returns ISO start and end dates for "thisWeek", "thisMonth", "thisYear"
//  */
// export function getDateRange(range) {
//   const today = new Date();
//   let startDate, endDate;

//   switch (range) {
//     case "thisWeek": {
//       const day = today.getDay();
//       const diffToMonday = today.getDate() - day + (day === 0 ? -6 : 1);
//       startDate = new Date(today.getFullYear(), today.getMonth(), diffToMonday);
//       endDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
//       break;
//     }
//     case "thisMonth": {
//       startDate = new Date(today.getFullYear(), today.getMonth(), 1);
//       endDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
//       break;
//     }
//     case "thisYear": {
//       startDate = new Date(today.getFullYear(), 0, 1);
//       endDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
//       break;
//     }
//     default:
//       return null;
//   }

//   return toISOWithOffset(startDate, endDate);
// }

/**
 * Format Date to "YYYY-MM-DD HH:mm:ss.SSS±HH:MM"
 */
// src/utils/dateHelper.js
function formatDateTimeWithOffset(date) {
  const pad = (n, width = 2) => String(n).padStart(width, "0");

  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  const seconds = pad(date.getSeconds());
  const millis = pad(date.getMilliseconds(), 3);

  const offsetMin = date.getTimezoneOffset();
  const sign = offsetMin > 0 ? "-" : "+";
  const absMin = Math.abs(offsetMin);
  const offsetHours = pad(Math.floor(absMin / 60));
  const offsetMinutes = pad(absMin % 60);

  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}.${millis}${sign}${offsetHours}:${offsetMinutes}`;
}

export function toISOWithOffset(start, end) {
  start.setHours(0, 0, 0, 0);
  end.setHours(23, 59, 59, 999);

  return {
    startWithOffset: formatDateTimeWithOffset(start),
    endWithOffset: formatDateTimeWithOffset(end),
  };
}

export function getDateRange(range) {
  const today = new Date();
  let startDate, endDate;

  switch (range) {
    case "thisWeek": {
      const day = today.getDay();
      const diffToMonday = today.getDate() - day + (day === 0 ? -6 : 1);
      startDate = new Date(today.getFullYear(), today.getMonth(), diffToMonday);
      endDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      break;
    }
    case "thisMonth": {
      startDate = new Date(today.getFullYear(), today.getMonth(), 1);
      endDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      break;
    }
    case "thisYear": {
      startDate = new Date(today.getFullYear(), 0, 1);
      endDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      break;
    }
    default:
      return null;
  }

  return toISOWithOffset(startDate, endDate);
}
