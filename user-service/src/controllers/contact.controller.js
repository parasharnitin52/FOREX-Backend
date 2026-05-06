// src/controllers/contact.controller.js
import { Contact } from "../db/index.js";
import { Op } from "sequelize";

import { logAudit } from "../utils/auditlogger.js";
import {createSubscriber} from "../services/subscriber.service.js";   
import { Subscriber } from "../db/index.js";

// Save a new contact
/*
export const submitContactForm = async (req, res) => {
  try {
    const { name, email, message , phoneNumber} = req.body;

    const contact = await Contact.create({ name, email, message, phoneNumber });

    res.status(201).json({
      message: "Contact form submitted successfully",
      contact,
    });
  } catch (error) {
    console.error("Error submitting contact form:", error);
    res.status(500).json({ message: "Error submitting contact form" });
  }
};
*/
export const submitContactForm = async (req, res) => {
  try {
    const { name, email, message, phoneNumber , EnquiryType } = req.body;

    // Validate required fields
    if (!name) {
      return res.status(400).json({ message: "Name is required" });
    }
    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }
    if (!message) {
      return res.status(400).json({ message: "Message is required" });
    }
    if (!phoneNumber) {
      return res.status(400).json({ message: "Phone number is required" });
    }

        // Validate EnquiryType
    const allowedEnquiryTypes = [
      "Contacts",
      "Transfer Money Abroad",
      "International Sim Card",
      "Travel Insurance",
      "Forex Card",
      "Remittance"
    ];

    if (EnquiryType && !allowedEnquiryTypes.includes(EnquiryType)) {
      return res.status(400).json({ message: "Invalid EnquiryType" });
    }

    // Optional: Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: "Invalid email format" });
    }

    // Optional: Phone number format validation (8–15 digits, optional +)
    const phoneRegex = /^\+?\d{8,15}$/;
    if (!phoneRegex.test(phoneNumber)) {
      return res.status(400).json({ message: "Phone number must be 8 to 15 digits and can start with '+'" });
    }

    // Create the contact entry
    const contact = await Contact.create({ name, email, message, phoneNumber ,EnquiryType: EnquiryType || "Contacts",});

    
    // 📝 Audit log here (after creation, before success response)
    await logAudit({
      userId: null,                   // Likely anonymous, set as null
      userName: name,                 // Use provided name
      userType: "Guest",              // Or set string like "WebUser"
      activity: "Contact form submitted"
    });

    res.status(201).json({
      message: "Contact form submitted successfully",
      contact,
    });
  } catch (error) {
    console.error("Error submitting contact form:", error);
    res.status(500).json({ message: "Error submitting contact form" });
  }
};


// Fetch all contacts
export const getAllContacts = async (req, res) => {
  try {
    // 📌 Pagination parameters
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    // 📅 Date filter (optional)
    const { startDate, endDate ,enquiryType, search} = req.query;
    const where = {};

    if (startDate && endDate) {
      where.createdAt = {
        [Op.between]: [new Date(startDate), new Date(endDate)],
      };
    } else if (startDate) {
      where.createdAt = {
        [Op.gte]: new Date(startDate),
      };
    } else if (endDate) {
      where.createdAt = {
        [Op.lte]: new Date(endDate),
      };
    }

      // 🧩 Filter by EnquiryType
    if (enquiryType) {
      where.EnquiryType = enquiryType;
    }

    // 🔍 Search by Name OR EnquiryType
    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { EnquiryType: { [Op.iLike]: `%${search}%` } },
      ];
    }

    // 🧩 Fetch contacts with filters and pagination
    const { count, rows: contacts } = await Contact.findAndCountAll({
      where,
      order: [["createdAt", "DESC"]],
      limit,
      offset,
    });

    // 📄 Pagination info
    const totalPages = Math.ceil(count / limit);

    res.status(200).json({
      success: true,
      statusCode: 200,
      message: "Contacts fetched successfully",
      pagination: {
        totalItems: count,
        totalPages,
        currentPage: page,
        pageSize: limit,
      },
      data: contacts,
    });
  } catch (error) {
    console.error("❌ Error fetching contacts:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching contacts",
    });
  }
};







export const createSubscriberController = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: "Email is required" });
    }
    // Validate email format (optional)
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ success: false, message: "Invalid email format" });
    }
    // Create subscriber
    await createSubscriber(email);
    return res.status(201).json({ success: true, message: "Subscribed successfully" });
  } catch (err) {
    console.error("Error creating subscriber:", err);
    // Handle duplicate
    if (err.name === "SequelizeUniqueConstraintError") {
      return res.status(409).json({ success: false, message: "Email already subscribed" });
    }
    return res.status(500).json({ success: false, message: "Failed to subscribe" });
  }
};



// GET /api/contacts/subscribers
export const getAllSubscribersController = async (req, res) => {
  try {
    const subscribers = await Subscriber.findAll({
      attributes: ["email"], // Only fetch the email field
      raw: true
    });
    const emails = subscribers.map(sub => sub.email);
    return res.status(200).json({
      success: true,
      count: emails.length,
      emails
    });
  } catch (err) {
    console.error("Error fetching subscribed emails:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch subscriber emails"
    });
  }
};
