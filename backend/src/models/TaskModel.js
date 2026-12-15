const mongoose = require("mongoose")

const taskSchema= new mongoose.Schema({
    title:{
        type:String,
        required:true,

    },
    description:{
        type:String,
        // required:true,
        default:" ",
         trim: true
    },
    status:{
        type:String,
        required:true,
        enum:["pending","completed", "in-progress","cancelled"],
        default:"pending"
    },
    priority:{
type:String,
required:true,
enum:["low","medium","high"],
default:"medium"
    },
    dueDate:{
         type: Date,
      default: null  
    },
    goal: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Goal",
        default: null
    },
    project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", default: null },
    resources: [{
        type: { type: String, enum: ["link", "file"], required: true },
        url: { type: String, trim: true, default: "" },
        name: { type: String, trim: true, default: "" },
        path: { type: String, trim: true, default: "" },
        mimeType: { type: String, trim: true, default: "" },
        size: { type: Number, default: 0 }
    }],
    // Legacy single-resource fields remain readable for existing tasks.
    resourceUrl: { type: String, trim: true, default: "" },
    resourceFile: { name: String, path: String, mimeType: String, size: Number },

    user:{
        type:mongoose.Schema.Types.ObjectId,
    ref:"User",
        required:true

    },
    userName: {
  type: String,
  required: true
},
reqId: {
    type: String,
    required: true,
    trim: true
}
},

    {timestamps:true,}
);
taskSchema.index(
    { user: 1, reqId: 1 },
    { unique: true }
);

module.exports= mongoose.model("Task", taskSchema)

