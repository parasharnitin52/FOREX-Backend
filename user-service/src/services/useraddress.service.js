import { UserAddress } from "../db/index.js";
import { ApiError } from "../utils/apierror.js";
import { STATE_CITY_MAP } from "../utils/statecitymap.js";

const validateStateCity = (state, city) => {
  if (!STATE_CITY_MAP[state]) {
    throw new ApiError(400, "Invalid state");
  }
  if (!STATE_CITY_MAP[state].includes(city)) {
    throw new ApiError(400, "Invalid city for the selected state");
  }
};

class UserAddressService {
  async getAllAddresses(userId) {
    const addresses = await UserAddress.findAll({ where: { userId } });
    return addresses.map(addr => ({
      id: addr.id,
      name: addr.name,
      city: addr.city,
      pincode: addr.pincode,
      landmark: addr.landmark,
      state: addr.state,
      country: addr.country
    }));
  }


  async getAddressById(userId, addressId) {
  const address = await UserAddress.findOne({
    where: { id: addressId, userId },
    attributes: [
      "id",
      "name",
      "streetAddress",
      "landmark",
      "state",
      "city",
      "pincode",
      "country"
    ]
  });

  if (!address) throw new ApiError(404, "Address not found");
  return address;
}

  async createAddress(userId, data) {
    if (!data.name || data.name.trim() === "") throw new ApiError(400, "Name is required");
    validateStateCity(data.state, data.city);

    const address = await UserAddress.create({ ...data, userId });
    return {
      id: address.id,
      name: address.name,
      streetAddress: address.streetAddress,
      landmark: address.landmark,
      state: address.state,
      city: address.city,
      pincode: address.pincode,
      country: address.country
    };
  }

  async updateAddress(userId, addressId, data) {
    if (!data.name || data.name.trim() === "") throw new ApiError(400, "Name is required");
    validateStateCity(data.state, data.city);

    const address = await UserAddress.findOne({ where: { id: addressId, userId } });
    if (!address) throw new ApiError(404, "Address not found");

    await address.update(data);
    return {
      id: address.id,
      name: address.name,
      streetAddress: address.streetAddress,
      landmark: address.landmark,
      state: address.state,
      city: address.city,
      pincode: address.pincode,
      country: address.country
    };
  }

  async deleteAddress(userId, addressId) {
    const address = await UserAddress.findOne({ where: { id: addressId, userId } });
    if (!address) throw new ApiError(404, "Address not found");

    await address.destroy();
    return true;
  }
}

export default new UserAddressService();
