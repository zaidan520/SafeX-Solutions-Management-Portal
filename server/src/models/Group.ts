import mongoose, { Schema, type InferSchemaType } from "mongoose";

const attendanceSchema = new Schema(
  {
    candidateId: { type: Schema.Types.ObjectId, ref: "Candidate", required: true },
    date: { type: Date, required: true },
    present: { type: Boolean, required: true },
  },
  { _id: false },
);

const groupSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    track: { type: String, required: true, trim: true },
    mentorId: { type: Schema.Types.ObjectId, ref: "Mentor", required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    memberIds: [{ type: Schema.Types.ObjectId, ref: "Candidate" }],
    attendance: [attendanceSchema],
  },
  { timestamps: true },
);

export type GroupDocument = InferSchemaType<typeof groupSchema>;
export const Group = mongoose.model("Group", groupSchema);
