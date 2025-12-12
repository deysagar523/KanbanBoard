import jwt from "jsonwebtoken";
import { config } from "../config";
import { blacklistToken, isTokenBlacklisted } from "./redis";

export interface TokenPayload {
  userId: string;
  email: string;
  role: string;
}

export const generateAccessToken = (payload: TokenPayload): string => {
  return jwt.sign(payload, config.jwt.accessSecret, {
    expiresIn: config.jwt.accessExpiry,
  } as jwt.SignOptions);
};

export const generateRefreshToken = (payload: TokenPayload): string => {
  return jwt.sign(payload, config.jwt.refreshSecret, {
    expiresIn: config.jwt.refreshExpiry,
  } as jwt.SignOptions);
};

export const verifyAccessToken = (token: string): TokenPayload => {
  return jwt.verify(token, config.jwt.accessSecret) as TokenPayload;
};

export const verifyRefreshToken = (token: string): TokenPayload => {
  return jwt.verify(token, config.jwt.refreshSecret) as TokenPayload;
};

export const blacklistRefreshToken = async (token: string): Promise<void> => {
  // 7 days in seconds
  const expirySeconds = 7 * 24 * 60 * 60;
  await blacklistToken(token, expirySeconds);
};

export const isRefreshTokenBlacklisted = async (
  token: string
): Promise<boolean> => {
  return isTokenBlacklisted(token);
};
