/* global process */
import dotenv from "dotenv";

dotenv.config();

const env = {
  PORT: process.env.PORT || 5000,
  MONGODB_URI: process.env.MONGODB_URI,
  DATABASE_NAME: process.env.DATABASE_NAME,
  B_COL: process.env.B_COL,
  C_COL: process.env.C_COL,
  P_COL: process.env.P_COL || "college_poi",
};

export default env;

export const { PORT, MONGODB_URI, DATABASE_NAME, B_COL, C_COL, P_COL } = env;
