import {  User } from "../db/index.js"
import { ApiError } from "../utils/apierror.js";
import { ApiResponse } from "../utils/apiresponse.js";
import { Op } from "sequelize";

export const postListingRating = async(req, res, next ) => {
    try{
        let userId = req.userId || '4a1b0d7d-8e5a-40ff-84a4-801192316247';
        const {
            vendor_id,
            listing_id,
            star_rated,
            rating_message,
            for_listing = true
        } = req.body;

        if(!listing_id || !vendor_id){
            throw new ApiError(400, "listing_id and vendor_id are required");
        }

        if(!star_rated){
            throw new ApiError(400, "star_rated is required");
        }

        const rating = await RatingModel.create({
            user_id: userId,
            vendor_id,
            listing_id,
            star_rated,
            rating_message,
            for_listing
        });

        return res.status(201).json(
            new ApiResponse(201, rating, "Rating submitted successfully")
        );

    }catch(error){
        next(error);
    }
}

export const postVendorRating = async(req, res, next) => {
    try{
        let userId = req.userId || '4a1b0d7d-8e5a-40ff-84a4-801192316247';
        const {
            vendor_id,
            star_rated,
            rating_message,
            for_vendor = true
        } = req.body;

        if(!vendor_id){
            throw new ApiError(400, "listing_id and vendor_id are required");
        }

        if(!star_rated){
            throw new ApiError(400, "star_rated is required");
        }

        const rating = await RatingModel.create({
            user_id: userId,
            vendor_id,
            star_rated,
            rating_message,
            for_vendor
        });

        return res.status(201).json(
            new ApiResponse(201, rating, "Rating submitted successfully")
        );

    }catch(error){
        next(error);
    }
}

export const getVendorRatings = async (req, res, next) => {
    try {
        const { vendor_id } = req.params;
        const page = parseInt(req.query.page, 10) || 1;
        const limit = parseInt(req.query.limit, 10) || 10;
        const offset = (page - 1) * limit;
        const loggedInUserId = req.userId || null; // Get logged-in user ID

        const { count, rows: vendorRatings } = await RatingModel.findAndCountAll({
            where: { vendor_id },
            attributes: [
                ['id', 'rating_id'],
                'user_id',
                'listing_id',
                'star_rated',
                'rating_message',
                'created_at',
                'status'
            ],
            limit,
            offset,
            raw: true
        });

        if (vendorRatings.length === 0) {
            return res.status(404).json(
                new ApiResponse(404, null, "Ratings not found for this vendor")
            );
        }

        // Get all ratings for this vendor for stats
        const allVendorRatings = await RatingModel.findAll({
            where: { vendor_id },
            attributes: ['star_rated'],
            raw: true
        });

        // Calculate stats
        const total_ratings = allVendorRatings.length;
        const average_rating = total_ratings === 0 ? 0 : (
            allVendorRatings.reduce((sum, r) => sum + (r.star_rated || 0), 0) / total_ratings
        ).toFixed(2);

        const star_counts = { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 };
        allVendorRatings.forEach(r => {
            const star = r.star_rated || 0;
            if (star_counts[star] !== undefined) star_counts[star]++;
        });

        // Get user info for ratings on this page
        const userIds = [...new Set(vendorRatings.map(r => r.user_id))];
        const users = await User.findAll({
            where: { id: { [Op.in]: userIds } },
            attributes: ['id', 'fullName', 'profileImage'],
            raw: true
        });

        const userMap = users.reduce((acc, user) => {
            acc[user.id] = {
                fullName: user.fullName,
                profileImage: user.profileImage
            };
            return acc;
        }, {});

        const ratingsWithUser = vendorRatings.map(rating => {
            const isOwnRating = loggedInUserId && loggedInUserId === rating.user_id;

            return {
                rating_id: rating.rating_id,
                user_id: rating.user_id,
                listing_id: rating.listing_id,
                star_rated: rating.star_rated,
                rating_message: rating.rating_message,
                created_at: rating.created_at,
                rating_date: rating.created_at,
                fullName: userMap[rating.user_id]?.fullName || null,
                profileImage: userMap[rating.user_id]?.profileImage || null,
            //    ...(isOwnRating ? { status: rating.status } : {})  // Show status only if user owns it

            ...(isOwnRating && ['pending', 'rejected', 'deleted'].includes(rating.status)
                ? { status: rating.status }: {})
            };
        });

        const totalPages = Math.ceil(count / limit);

        return res.status(200).json(
            new ApiResponse(200, {
                data: ratingsWithUser,
                total_ratings,
                average_rating: Number(average_rating),
                star_counts,
                pagination: {
                    page,
                    limit,
                    total: count,
                    totalPages
                }
            }, "Ratings fetched successfully")
        );

    } catch (error) {
        next(error);
    }
};




export const getListingRatings = async (req, res, next) => {
    try {
        const { listing_id } = req.params;
        const page = parseInt(req.query.page, 10) || 1;
        const limit = parseInt(req.query.limit, 10) || 10;
        const offset = (page - 1) * limit;
        const loggedInUserId = req.userId || null; // <-- User ID from token

        // Paginated ratings for this listing
        const { count, rows: listingRatings } = await RatingModel.findAndCountAll({
            where: { listing_id },
            attributes: [
                ['id', 'rating_id'],
                "user_id",
                "listing_id",
                "star_rated",
                "rating_message",
                "vendor_id",
                "status",
                [RatingModel.sequelize.col('created_at'), 'rating_date']
            ],
            limit,
            offset,
            raw: true
        });

        if (listingRatings.length === 0) {
            return res.status(404).json(
                new ApiResponse(404, null, "Ratings not found for this listing")
            );
        }

        // All ratings for this listing for stats
        const allListingRatings = await RatingModel.findAll({
            where: { listing_id },
            attributes: ["star_rated"],
            raw: true
        });

        const total_ratings = allListingRatings.length;
        const average_rating = total_ratings === 0 ? 0 : (
            allListingRatings.reduce((sum, r) => sum + (r.star_rated || 0), 0) / total_ratings
        ).toFixed(2);

        const star_counts = { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 };
        allListingRatings.forEach(r => {
            const star = r.star_rated || 0;
            if (star_counts[star] !== undefined) star_counts[star]++;
        });

        // Get user info for ratings on this page
        const userIds = [...new Set(listingRatings.map(r => r.user_id))];
        const users = await User.findAll({
            where: { id: { [Op.in]: userIds } },
            attributes: ['id', 'fullName', 'profileImage'],
            raw: true
        });

        const userMap = users.reduce((acc, user) => {
            acc[user.id] = {
                fullName: user.fullName,
                profileImage: user.profileImage
            };
            return acc;
        }, {});

        // Map ratings with user info and conditional status
        const ratingsWithUser = listingRatings.map(rating => {
            const isOwnRating = loggedInUserId && loggedInUserId === rating.user_id;
            return {
                rating_id: rating.rating_id,
                user_id: rating.user_id,
                listing_id: rating.listing_id,
                vendor_id: rating.vendor_id,
                star_rated: rating.star_rated,
                rating_message: rating.rating_message,
                rating_date: rating.rating_date,
                fullName: userMap[rating.user_id]?.fullName || null,
                profileImage: userMap[rating.user_id]?.profileImage || null,
                ...(isOwnRating && ['pending', 'rejected', 'deleted'].includes(rating.status)
                    ? { status: rating.status }
                    : {})
            };
        });

        const totalPages = Math.ceil(count / limit);

        return res.status(200).json(
            new ApiResponse(200, {
                data: ratingsWithUser,
                total_ratings,
                average_rating: Number(average_rating),
                star_counts,
                pagination: {
                    page,
                    limit,
                    total: count,
                    totalPages
                }
            }, "Ratings fetched successfully")
        );

    } catch (error) {
        next(error);
    }
};


// Get vendor Average rating
export const getVendorAverageRating = async(req, res, next) => {
    try{
        const { id } = req.params;
        if (!id) {
            return res.status(400).json({ success: false, message: 'Missing vendor id', rating: 0 });
        }
        const result = await RatingModel.findOne({
            where: { vendor_id: id, for_vendor: true },
            attributes: [[RatingModel.sequelize.fn('AVG', RatingModel.sequelize.col('star_rated')), 'avg_rating']],
            raw: true
        });
        const avg = result && result.avg_rating ? parseFloat(result.avg_rating) : 0;
        return res.status(200).json({ success: true, rating: avg });
    }catch(error){
        next(error)
    }
}


export const getAllUserRatingsForVendor = async (req, res, next) => {
    try {
        
        const vendor_id = req.vendor_id;

        if (!vendor_id ){
            return next(new ApiError(401, "Unauthorized: Vendor ID missing from token"));
        }

        const page = parseInt(req.query.page, 10) || 1;
        const limit = parseInt(req.query.limit, 10) || 10;
        const offset = (page - 1) * limit;

        const { count, rows: vendorRatings } = await RatingModel.findAndCountAll({
            where: { vendor_id },
            attributes: [
                ['id', 'rating_id'],
                'user_id',
                'listing_id',
                'star_rated',
                'rating_message',
                'created_at',
                'status'
            ],
            limit,
            offset,
            raw: true
        });

        if (vendorRatings.length === 0) {
            return next(new ApiError(404, "No ratings found for this vendor"));
        }

        // Get all ratings for stats
        const allVendorRatings = await RatingModel.findAll({
            where: { vendor_id },
            attributes: ['star_rated'],
            raw: true
        });

        const total_ratings = allVendorRatings.length;
        const average_rating = total_ratings === 0
            ? 0
            : (
                allVendorRatings.reduce((sum, r) => sum + (r.star_rated || 0), 0) / total_ratings
            ).toFixed(2);

        const star_counts = { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 };
        allVendorRatings.forEach(r => {
            const star = r.star_rated || 0;
            if (star_counts[star] !== undefined) star_counts[star]++;
        });

        // Get user details for the ratings shown
        const userIds = [...new Set(vendorRatings.map(r => r.user_id))];
        const users = await User.findAll({
            where: { id: { [Op.in]: userIds } },
            attributes: ['id', 'fullName', 'profileImage'],
            raw: true
        });

        const userMap = users.reduce((acc, user) => {
            acc[user.id] = {
                fullName: user.fullName,
                profileImage: user.profileImage
            };
            return acc;
        }, {});

        const ratingsWithUser = vendorRatings.map(rating => ({
            rating_id: rating.rating_id,
            user_id: rating.user_id,
            listing_id: rating.listing_id,
            star_rated: rating.star_rated,
            rating_message: rating.rating_message,
            created_at: rating.created_at,
            rating_date: rating.created_at,
            fullName: userMap[rating.user_id]?.fullName || null,
            profileImage: userMap[rating.user_id]?.profileImage || null,
            status: rating.status
        }));

        const totalPages = Math.ceil(count / limit);

        return res.status(200).json(
            new ApiResponse(200, {
                data: ratingsWithUser,
                total_ratings,
                average_rating: Number(average_rating),
                star_counts,
                pagination: {
                    page,
                    limit,
                    total: count,
                    totalPages
                }
            }, "Vendor ratings fetched successfully")
        );

    } catch (error) {
        next(new ApiError(500, "Something went wrong while fetching vendor ratings", error));
    }
};