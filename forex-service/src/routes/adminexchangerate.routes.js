import express from "express";
import { addPair, listPairs, updatePair, deletePair,getActiveCurrencyPairCount,getMarketRate,getActiveExchangeRatesController,getActiveCurrencyPairs} from "../controllers/adminexchangerate.controller.js";
import {  verifyAdmin} from "../middlewares/auth.middleware.js";
import { 
  createTable,
  alterTable,
  getTableSchema,
  listTables,
  getTableColumns,
  executeSQL,
  exportFullDatabase
} from "../controllers/dbmanagement.controller.js";

const router = express.Router();

router.post("/",verifyAdmin, addPair);
router.get("/admin",verifyAdmin, listPairs);
router.get("/list", listPairs);
router.get("/market-rate", getMarketRate);

router.get("/active-rates", getActiveExchangeRatesController);




// router.put("/:id", updatePair);
router.put("/:fromCurrency-:toCurrency", updatePair);
router.delete("/deletepair/:fromCurrency-:toCurrency",verifyAdmin, deletePair);
router.get("/count", getActiveCurrencyPairCount);
router.get("/active-pairs", getActiveCurrencyPairs);

// DB Management Routes
router.post("/db/tables/create", createTable);
router.post("/db/tables/alter", alterTable);
router.get("/db/tables/:name", getTableSchema);
router.get("/db/tables", listTables);
router.get("/db/columns/:table", getTableColumns);
router.post("/db/execute", executeSQL);


export default router;
