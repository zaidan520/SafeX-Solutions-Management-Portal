import mongoose, { Schema, type InferSchemaType } from "mongoose";

const announcementSchema = new Schema(
  {
    groupId: { type: Schema.Types.ObjectId, ref: "Group", required: true },
    title: { type: String, required: true, trim: true },
    body: { type: String, required: true, trim: true },
    authorId: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

export type AnnouncementDocument = InferSchemaType<typeof announcementSchema>;
export const Announcement = mongoose.model("Announcement", announcementSchema);
