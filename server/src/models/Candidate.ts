import mongoose, { Schema, type InferSchemaType } from "mongoose";

const candidateSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    university: { type: String, required: true, trim: true },
    program: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["Applied", "Interviewing", "Shortlisted", "Active", "Completed", "Rejected"],
      default: "Applied",
    },
    mentorId: { type: Schema.Types.ObjectId, ref: "Mentor" },
    groupId: { type: Schema.Types.ObjectId, ref: "Group" },
    score: { type: Number, required: true, min: 0, max: 100 },
    attendanceRate: { type: Number, required: true, min: 0, max: 100 },
    joinedAt: { type: Date, required: true },
    notes: { type: String, default: "", maxlength: 600 },
  },
  { timestamps: true },
);

export type CandidateDocument = InferSchemaType<typeof candidateSchema>;
export const Candidate = mongoose.model("Candidate", candidateSchema);
