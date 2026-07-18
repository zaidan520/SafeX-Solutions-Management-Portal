import mongoose, { Schema, type InferSchemaType } from "mongoose";

const mentorSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    expertise: { type: String, required: true, trim: true },
    capacity: { type: Number, required: true, min: 1, max: 30 },
    active: { type: Boolean, default: true },
    userId: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

export type MentorDocument = InferSchemaType<typeof mentorSchema>;
export const Mentor = mongoose.model("Mentor", mentorSchema);
