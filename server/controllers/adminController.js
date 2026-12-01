const User = require("../models/User");
const Movie = require("../models/Movie");

// GET /api/admin/stats
exports.getStats = async (req, res, next) => {
    try {
        const [userCount, movieCount, ratedCount, topMovies, topGenres, recentUsers] =
            await Promise.all([
                User.countDocuments(),
                Movie.countDocuments(),
                Movie.countDocuments({ rating: { $ne: null } }),

                // The most-saved movies across all libraries
                Movie.aggregate([
                    { $group: { _id: "$imdbID", title: { $first: "$title" }, count: { $sum: 1 } } },
                    { $sort: { count: -1, title: 1 } },
                    { $limit: 10 },
                    { $project: { _id: 0, imdbID: "$_id", title: 1, count: 1 } },
                ]),

                // Genre popularity. One movie can list several, so split them.
                Movie.aggregate([
                    { $match: { genre: { $nin: ["", null] } } },
                    { $project: { genres: { $split: ["$genre", ", "] } } },
                    { $unwind: "$genres" },
                    { $group: { _id: "$genres", count: { $sum: 1 } } },
                    { $sort: { count: -1, _id: 1 } },
                    { $limit: 10 },
                    { $project: { _id: 0, genre: "$_id", count: 1 } },
                ]),

                // Account names and join dates only. No library contents.
                User.find().sort({ createdAt: -1 }).limit(10).select("username role createdAt").lean(),
            ]);

        // Average user rating across everything rated
        const [ratingStats] = await Movie.aggregate([
            { $match: { rating: { $ne: null } } },
            { $group: { _id: null, average: { $avg: "$rating" } } },
        ]);

        res.json({
            users: userCount,
            movies: movieCount,
            rated: ratedCount,
            averageRating: ratingStats ? Number(ratingStats.average.toFixed(2)) : null,
            moviesPerUser: userCount ? Number((movieCount / userCount).toFixed(1)) : 0,
            topMovies,
            topGenres,
            recentUsers,
        });
    } catch (err) {
        next(err);
    }
};