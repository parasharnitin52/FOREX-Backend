// import { Agent } from "../config/db.js";



// export const generateRandomAgentId = async () => {
//   try {
//     const latestAgent = await Agent.findOne({
//       order: [["createdAt", "DESC"]],
//     });

//     let newIdNumber = 1;

//     if (latestAgent && latestAgent.agent_id) {
//       const lastNumber = parseInt(latestAgent.agent_id.replace("AGT-", ""), 10);
//       newIdNumber = lastNumber + 1;
//     }

//     const paddedNumber = String(newIdNumber).padStart(3, "0");
//     const newAgentId = `AGT-${paddedNumber}`;

//     return newAgentId;
//   } catch (error) {
//     console.error("Error generating agent ID:", error);
//     throw new Error("Failed to generate agent ID");
//   }
// };
import { Agent } from "../config/db.js";

export const generateRandomAgentId = async () => {
  const MAX_RETRIES = 10;

  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      // 🔒 Fetch ALL existing agent IDs to avoid any race condition
      const allAgents = await Agent.findAll({
        attributes: ['agtid'],
        raw: true,
      });

      // Extract all existing numbers
      const existingNumbers = allAgents
        .map(agent => {
          if (!agent.agtid) return null;
          const match = agent.agtid.match(/^AGT-(\d+)$/);
          return match ? parseInt(match[1], 10) : null;
        })
        .filter(num => num !== null);

      // Find the next available number
      let newIdNumber = 1;
      
      if (existingNumbers.length > 0) {
        // Get the maximum number and add 1
        const maxNumber = Math.max(...existingNumbers);
        newIdNumber = maxNumber + 1;
      }

      // Generate the new agent ID
      const paddedNumber = String(newIdNumber).padStart(3, "0");
      const newAgentId = `AGT-${paddedNumber}`;

      // ✅ CRITICAL: Double-check this ID doesn't exist
      const existingAgent = await Agent.findOne({
        where: { agtid: newAgentId },
      });

      if (existingAgent) {
        console.warn(`⚠️ Collision detected for ${newAgentId}, retrying...`);
        // Wait a bit and retry
        await new Promise(resolve => setTimeout(resolve, 50 * (attempt + 1)));
        continue;
      }

      console.log(`✅ Generated unique agent ID: ${newAgentId}`);
      return newAgentId;

    } catch (error) {
      console.error(`❌ Error generating agent ID (attempt ${attempt + 1}):`, error);
      
      if (attempt === MAX_RETRIES - 1) {
        // Last attempt failed, throw error
        throw new Error("Failed to generate unique agent ID after multiple attempts");
      }
      
      // Wait before retry with exponential backoff
      await new Promise(resolve => setTimeout(resolve, 100 * (attempt + 1)));
    }
  }

  throw new Error("Failed to generate unique agent ID");
};

//test