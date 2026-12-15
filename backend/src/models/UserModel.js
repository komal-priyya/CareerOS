const mongoose = require('mongoose')

const userSchema = new mongoose.Schema({
    
        name:{
            type:String,
            required:true,
            trim:true,
            minlength:2,
            maxlength:50,
        },
        email:{
            type:String,
            required:true,
            unique:true,
            trim:true,
            lowercase:true
        },
        password:{
            type:String,
            required:true,
            select:false,
        },
        role: {
            type: String,
            enum: ["student", "admin", "recruiter"],
            default: "student"
        },
        profilePicture: {
            type: String,
            default: ""
        },
        // Retain the old field so existing photos can still be read.
        profilePhoto:{
type:String,
default:""
        }
    
},
{
    timestamps:true,
}
)
const User = mongoose.model("User",userSchema)
module.exports= User