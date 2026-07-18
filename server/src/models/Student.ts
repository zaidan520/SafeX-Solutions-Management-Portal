import mongoose, { Schema, type InferSchemaType } from "mongoose";

const studentSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    userId: { type: Schema.Types.ObjectId, ref: "User" },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export type StudentDocument = InferSchemaType<typeof studentSchema>;
export const Student = mongoose.model("Student", studentSchema);
