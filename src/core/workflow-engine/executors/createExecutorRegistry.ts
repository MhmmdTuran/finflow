import type { WorkflowExecutorRegistry } from "../types/executor.ts";
import { executeCompareValues } from "./compareValues.ts";
import { executeGetFundingRate } from "./getFundingRate.ts";
import { executeGetMarketPrice } from "./getMarketPrice.ts";
import { executeManualTrigger } from "./manualTrigger.ts";
import { executeMathematicalOperation } from "./mathematicalOperation.ts";
import { executePriceAlertTrigger } from "./priceAlertTrigger.ts";
import { executeScheduleTrigger } from "./scheduleTrigger.ts";
import { executeSendNotification } from "./sendNotification.ts";

export function createExecutorRegistry(): WorkflowExecutorRegistry {
  return {
    manualTrigger: executeManualTrigger,
    scheduleTrigger: executeScheduleTrigger,
    priceAlertTrigger: executePriceAlertTrigger,
    getMarketPrice: executeGetMarketPrice,
    getFundingRate: executeGetFundingRate,
    mathematicalOperation: executeMathematicalOperation,
    compareValues: executeCompareValues,
    sendNotification: executeSendNotification,
  };
}
