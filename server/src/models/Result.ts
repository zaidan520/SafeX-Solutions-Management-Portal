import mongoose, { Schema, type InferSchemaType } from "mongoose";

const resultSchema = new Schema(
  {
    studentId: { type: Schema.Types.ObjectId, ref: "Student", required: true },
    semesterId: { type: Schema.Types.ObjectId, ref: "Semester", required: true },
    subjectId: { type: Schema.Types.ObjectId, ref: "Subject", required: true },
    grade: { type: Number, required: true, min: 0, max: 100 },
  },
  { timestamps: true },
);

resultSchema.index({ studentId: 1, semesterId: 1, subjectId: 1 }, { unique: true });

export type ResultDocument = InferSchemaType<typeof resultSchema>;
export const Result = mongoose.model("Result", resultSchema);
