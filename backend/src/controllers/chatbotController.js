import { dbGet } from '../config/db.js';

/**
 * Handle user messages to chatbot, routing FAQ and grievance tracking queries
 */
export async function handleChatbotMessage(req, res) {
  const { message } = req.body;
  if (!message) {
    return res.status(400).json({ success: false, message: 'Message content is required.' });
  }

  const query = message.trim().toLowerCase();
  let reply = "";

  try {
    // 1. Check if user is checking status (e.g., "JS-5" or "status JS-5")
    const ticketMatch = query.match(/js-(\d+)/i);
    if (ticketMatch) {
      const ticketId = parseInt(ticketMatch[1]);
      const complaint = await dbGet(
        `SELECT c.title, c.status, c.priority, d.name as department_name 
         FROM complaints c
         LEFT JOIN departments d ON c.department_id = d.id
         WHERE c.id = ?`,
        [ticketId]
      );

      if (complaint) {
        const statusClean = complaint.status.toUpperCase().replace('_', ' ');
        reply = `🔍 **Grievance Status Found:**\n\n` +
                `📌 **ID:** JS-${ticketId}\n` +
                `📁 **Title:** ${complaint.title}\n` +
                `🏢 **Department:** ${complaint.department_name}\n` +
                `⚡ **Priority:** ${complaint.priority.toUpperCase()}\n` +
                `🟢 **Current Status:** **${statusClean}**\n\n` +
                `You can view full tracking timelines by clicking "Track Complaint" on the home dashboard. Let me know if you need anything else!`;
      } else {
        reply = `❌ I searched our records but couldn't find a grievance with ID **JS-${ticketId}**. Please check the number and try again.`;
      }
    }
    // 2. FAQ Router
    else if (query.includes('how to submit') || query.includes('how do i file') || query.includes('file a complaint') || query.includes('post grievance')) {
      reply = `📝 **How to File a Grievance:**\n` +
              `1. Log in to your Citizen Portal.\n` +
              `2. Click on **"File Grievance"** from the sidebar or dashboard.\n` +
              `3. Write a title and describe the issue (the AI will automatically categorize it for you).\n` +
              `4. Select your District and Landmark/Location.\n` +
              `5. Upload any photo/document evidence and click Submit.\n\n` +
              `Would you like me to guide you to the login screen?`;
    } 
    else if (query.includes('what departments') || query.includes('departments') || query.includes('categories')) {
      reply = `🏢 **Departments Covered by JanSamadhan AI:**\n\n` +
              `• 🛣️ **Roads & Infrastructure** (Potholes, broken roads)\n` +
              `• 💧 **Delhi Jal Board** (Water supply, leaks, dirty water)\n` +
              `• ⚡ **Power & Electricity** (Load shedding, sparking transformers)\n` +
              `• 🗑️ **Municipal Sanitation** (Garbage accumulation, garbage vans)\n` +
              `• 🚌 **Public Transport** (DTC buses, Delhi Metro conditions)\n` +
              `• 🏥 **Health & Mohalla Clinics** (Medicines, doctor availability)\n` +
              `• 👮 **Delhi Police & Safety** (Street lighting, dark spot patrols)\n` +
              `• 🎓 **Education & Schools** (Government school facilities)`;
    } 
    else if (query.includes('ai') || query.includes('artificial intelligence') || query.includes('features')) {
      reply = `🤖 **How AI Powers JanSamadhan:**\n\n` +
              `1. **Auto-Categorization:** Our Natural Language Processing reads your text and routes it to the correct department immediately.\n` +
              `2. **Priority Prediction:** Estimates urgency (low, medium, high, critical) based on description safety triggers.\n` +
              `3. **Duplicate Detection:** Prevents multiple filings of the exact same local issue by linking similar nearby complaints.\n` +
              `4. **Sentiment Analysis:** Identifies customer dissatisfaction rates to report trends to the Chief Minister Office.`;
    } 
    else if (query.includes('hindi') || query.includes('भाषा') || query.includes('hindi support')) {
      reply = `🌐 **Multi-language Support / बहुभाषी सहायता:**\n\n` +
              `This portal fully supports both English and Hindi. You can toggle your preferred language at the top right of the navigation bar. \n\n` +
              `यह पोर्टल हिंदी और अंग्रेजी दोनों भाषाओं का समर्थन करता है। आप ऊपरी दाएं कोने से भाषा बदल सकते हैं।`;
    } 
    else if (query.includes('emergency') || query.includes('escalate') || query.includes('delay')) {
      reply = `⚠️ **Emergency Escalation:**\n\n` +
              `If your grievance breaches the SLA resolution time (e.g. 12 hours for Power, 24 hours for Water), it is automatically flagged as **Escalated** and appears on the Chief Minister's Executive Dashboard. You can also trigger escalation through the emergency contact menu.`;
    } 
    else if (query.includes('hello') || query.includes('hi') || query.includes('hey') || query.includes('namaste') || query.includes('help')) {
      reply = `👋 **Namaste! Welcome to Delhi JanSamadhan AI Chatbot.**\n\n` +
              `I am your virtual assistant for the Delhi CM Office Grievance Cell. You can ask me questions like:\n` +
              `• *"How do I file a complaint?"*\n` +
              `• *"What departments are covered?"*\n` +
              `• *"How does the AI work?"*\n` +
              `• Or type **"status JS-<ID>"** (e.g. *status JS-3*) to check your complaint progress!`;
    } 
    else {
      reply = `Thank you for your message. I am still training my AI skills, but I can help you look up grievances (type **"status JS-<ID>"**), list covered departments, or explain how to file a complaint. What can I help you with?`;
    }

    return res.json({ success: true, reply });
  } catch (error) {
    console.error('Chatbot handler error:', error);
    return res.status(500).json({ success: false, message: 'Server error processing chat request.' });
  }
}
