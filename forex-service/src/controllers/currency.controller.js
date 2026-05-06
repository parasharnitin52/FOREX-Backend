import { convertCurrency } from "../services/currency.service.js";

export async function currencyConvertController(req, res) {
  try {
    const { amount, from, to, orderType } = req.body;

    if (!amount || !from || !to || !orderType) {
      return res.status(400).json({
        success: false,
        message: "Please provide amount, from, and to currencies",
      });
    }

    const result = await convertCurrency(amount, from, to, orderType);

    return res.json({
      success: true,
      data: result,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
}
