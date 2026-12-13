const jwt = require("jsonwebtoken");

const generateTokenAndSetCookie = (user, res) => {
    // Create a token that expires after one day
    const token = jwt.sign(
        { id: user._id },
        process.env.JWT_SECRET_KEY,
        { expiresIn: "1d" }
    );

    // Use secure cookies in production
    const isProduction = process.env.NODE_ENV === "production";

    // Send the token as an HTTP cookie
    res.cookie("token", token, {
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax",
        maxAge: 24 * 60 * 60 * 1000
    });
};

module.exports = generateTokenAndSetCookie;