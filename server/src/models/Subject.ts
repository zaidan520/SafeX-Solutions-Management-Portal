import mongoose, { Schema, type InferSchemaType } from "mongoose";

const subjectSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    semesterId: { type: Schema.Types.ObjectId, ref: "Semester", required: true },
    assignedTeacherId: { type: Schema.Types.ObjectId, ref: "Teacher" },
  },
  { timestamps: true },
);

export type SubjectDocument = InferSchemaType<typeof subjectSchema>;
export const Subject = mongoose.model("Subject", subjectSchema);
