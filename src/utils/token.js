const jwt = require("jsonwebtoken");

const buildAccessToken = ({ id, email, role }) => {
  const expiresInMinutes = Number(process.env.ACCESS_TOKEN_EXPIRE_MINUTES || 60);

  return jwt.sign(
    { sub: id, email, role },
    process.env.SECRET_KEY || "dev-secret-key",
    {
      algorithm: process.env.ALGORITHM || "HS256",
      expiresIn: `${expiresInMinutes}m`
    }
  );
};

const verifyAccessToken = (token) => {
  return jwt.verify(
    token,
    process.env.SECRET_KEY || "dev-secret-key",
    {
      algorithms: [process.env.ALGORITHM || "HS256"]
    }
  );
};

module.exports = {
  buildAccessToken,
  verifyAccessToken
};
