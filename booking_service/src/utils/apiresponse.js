// export const successResponse = (res, message, data = {}, statusCode = 200) => {
//   return res.status(statusCode).json({
//     statusCode:200,
//     data: {
//       statusCode,
//       data,
//       message,
//       success: true
//     },
//     message,
//     success:true
//   });
// };

// export const errorResponse = (res, message, statusCode = 400) => {
//   return res.status(statusCode).json({
//     statusCode:200,
//     data: {
//       statusCode,
//       data: {},
//       message,
//       success: false
//     },
//     message
//   });
// };
export const successResponse = (res, message, data = {}, statusCode = 200) => {
  return res.status(statusCode).json({  // ✅ always 200
    statusCode: 200,
    data: {
      statusCode,
      data,
      message,
      success: true
    },
    message,
    success: true
  });
};

export const errorResponse = (res, message, statusCode = 400) => {
  return res.status(statusCode).json({  // ✅ always 200
    statusCode: 200,
    data: {
      statusCode,
      data: {},
      message,
      success: false
    },
    message,
    success: false
  });
};
