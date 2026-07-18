import mongoose, { Schema, type InferSchemaType } from "mongoose";

const taskSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    assigneeId: { type: Schema.Types.ObjectId, ref: "Candidate", required: true },
    groupId: { type: Schema.Types.ObjectId, ref: "Group", required: true },
    status: { type: String, enum: ["To Do", "In Progress", "Completed"], default: "To Do" },
    priority: { type: String, enum: ["Low", "Medium", "High"], default: "Medium" },
    dueDate: { type: Date, required: true },
  },
  { timestamps: true },
);

export type TaskDocument = InferSchemaType<typeof taskSchema>;
export const Task = mongoose.model("Task", taskSchema);
