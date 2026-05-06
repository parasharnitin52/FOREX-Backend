import UserAddressService from "../services/useraddress.service.js";
import { ApiResponse } from "../utils/apiresponse.js";
import { logAudit } from "../utils/auditlogger.js";



export const getAddresses = async (req, res) => {
  try {
    const userId = req.userId;
    const addresses = await UserAddressService.getAllAddresses(userId);



    return res.status(200).json(
      new ApiResponse(200, { statusCode: 200, addresses }, "Addresses fetched successfully")
    );
  } catch (err) {
    return res.status(200).json(
      new ApiResponse(err.statusCode || 500, { statusCode: err.statusCode || 500 }, err.message)
    );
  }
};

// GET specific address by addressId
export const getAddress = async (req, res) => {
  try {
    const userId = req.userId;
    const { addressId } = req.params;

    if (!addressId) throw new ApiError(400, "Address ID is required");

    const address = await UserAddressService.getAddressById(userId, addressId);

    await logAudit({
      userId,
      userName: req.userName,     // Use req.user.fullName, or fetch if not available on req
      userType: req.user?.role,   // Use req.user.role or fetch if needed
      activity: "Fetched address details"
    });

    return res
      .status(200)
      .json(new ApiResponse(200, { address }, "Address fetched successfully"));
  } catch (err) {
    return res
      .status(err.statusCode || 500)
      .json(new ApiResponse(err.statusCode || 500, {}, err.message));
  }
};



export const createAddress = async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId)
      return res.status(401).json(new ApiResponse(401, null, "User not authenticated"));

    const { name, streetAddress, landmark, pincode, state, city,country } = req.body;

    // Validate required fields
    if (!name) return res.status(400).json(new ApiResponse(400, null, "Name is required"));
    if (!streetAddress) return res.status(400).json(new ApiResponse(400, null, "Street address is required"));
    if (!landmark) return res.status(400).json(new ApiResponse(400, null, "Landmark is required"));
    if (!pincode) return res.status(400).json(new ApiResponse(400, null, "Pincode is required"));
    if (!state) return res.status(400).json(new ApiResponse(400, null, "State is required"));
    if (!city) return res.status(400).json(new ApiResponse(400, null, "City is required"));
    if (!country) return res.status(400).json(new ApiResponse(400, null, "Country is required"));

    const address = await UserAddressService.createAddress(userId, req.body);

       // 7️⃣ Log audit (place here, after creation)
    await logAudit({
      userId,
      userName: req.userName,     // Use req.user.fullName, or fetch if not available on req
      userType: req.user?.role,   // Use req.user.role or fetch if needed
      activity: "Address created"
    });


    return res.status(201).json(
      new ApiResponse(201, { statusCode: 201, address }, "Address created successfully")
    );
  } catch (err) {
    return res.status(500).json(
      new ApiResponse(err.statusCode || 500, { statusCode: err.statusCode || 500 }, err.message)
    );
  }
};

// ✅ Update an existing address
export const updateAddress = async (req, res) => {
  try {
    const userId = req.userId;
    const { addressId } = req.params;
    if (!userId)
      return res.status(401).json(new ApiResponse(401, null, "User not authenticated"));

    const { name, streetAddress, landmark, pincode, state, city,country } = req.body;

    // Validate required fields
    if (!name) return res.status(400).json(new ApiResponse(400, null, "Name is required"));
    if (!streetAddress) return res.status(400).json(new ApiResponse(400, null, "Street address is required"));
    if (!landmark) return res.status(400).json(new ApiResponse(400, null, "Landmark is required"));
    if (!pincode) return res.status(400).json(new ApiResponse(400, null, "Pincode is required"));
    if (!state) return res.status(400).json(new ApiResponse(400, null, "State is required"));
    if (!city) return res.status(400).json(new ApiResponse(400, null, "City is required"));
    if (!country) return res.status(400).json(new ApiResponse(400, null, "Country is required"));

    const address = await UserAddressService.updateAddress(userId, addressId, req.body);

     await logAudit({
      userId,
      userName: req.userName,     // or req.user.fullName
      userType: req.user?.role,
      activity: "Address updated"
    });

    return res.status(200).json(
      new ApiResponse(200, { statusCode: 200, address }, "Address updated successfully")
    );
  } catch (err) {
    return res.status(500).json(
      new ApiResponse(err.statusCode || 500, { statusCode: err.statusCode || 500 }, err.message)
    );
  }
};

export const deleteAddress = async (req, res) => {
  try {
    const userId = req.userId;
    const { addressId } = req.params;

    await UserAddressService.deleteAddress(userId, addressId);

    
    // 7Log audit (place here, after deletion)
    await logAudit({
      userId,
      userName: req.userName,     // or req.user.fullName
      userType: req.user?.role,
      activity: "Address deleted"
    });

    return res.status(200).json(
      new ApiResponse(200, { statusCode: 200 }, "Address deleted successfully")
    );
  } catch (err) {
    return res.status(200).json(
      new ApiResponse(err.statusCode || 500, { statusCode: err.statusCode || 500 }, err.message)
    );
  }
};
