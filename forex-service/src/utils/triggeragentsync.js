import axios from "axios";

const AGENT_SERVICE_URL = process.env.AGENT_SERVICE_URL || "http://localhost:8081";

/**
 * 🔔 Trigger agent service to sync rates after admin updates
 */
export async function triggerAgentRateSync() {
  try {
    console.log("🔔 Triggering agent service rate sync...");
    
    const response = await axios.post(
      `${AGENT_SERVICE_URL}/api/agent/rates/webhook/sync`,
      {},
      {
        timeout: 10000, // 10 second timeout
        headers: {
          "Content-Type": "application/json"
        }
      }
    );

    if (response.data.success) {
      console.log(
        `✅ Agent service synced successfully. Updated ${response.data.data?.updatedCount || 0} rates`
      );
      return {
        success: true,
        updatedCount: response.data.data?.updatedCount || 0
      };
    } else {
      console.warn("⚠️ Agent service sync returned unsuccessful response");
      return { success: false, message: "Sync returned unsuccessful" };
    }
  } catch (error) {
    // Don't throw error - log it and continue
    // This ensures admin updates work even if agent service is down
    console.error("❌ Failed to trigger agent service sync:", error.message);
    
    if (error.code === "ECONNREFUSED") {
      console.error("🔌 Agent service is not reachable. Please check if it's running.");
    } else if (error.code === "ETIMEDOUT") {
      console.error("⏱️ Agent service request timed out.");
    }
    
    return { 
      success: false, 
      message: error.message,
      error: error.code 
    };
  }
}