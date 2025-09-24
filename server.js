const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
require("dotenv").config();
const swaggerui = require("swagger-ui-express");
const swaggerDocument = require('./swagger.json');

const app = express();  
const PORT = process.env.PORT;


app.use("/api-docs",swaggerui.serve,swaggerui.setup(swaggerDocument));
 
app.use(cors());
app.use(bodyParser.json());

mongoose.connect(process.env.MONGODB_URI)
.then(()=>console.log("Connected to MongoDb"))
.catch((err)=>{
    console.log("MongoDB connection err:",err);
    process.exit(1);
});
const userSchema=new mongoose.Schema({
    username:{
        type:String,
        required:true,
        unique:true,
        maxlength:50
    },
    email:{
        type:String,
        required:true,
    },
    password:{
        type:String,
        required:true
    },
});
const User=mongoose.model("User",userSchema);

app.get("/users/:username",async(req,res)=>{
    const {username}=req.params;
    try{
        const user=await User.findOne({username}).exec();
        if(user){
            const{password, ...userWithoutPassword}=user.toObject();
            return res.json(userWithoutPassword);
        }else{
            res.status(404).json({message:"User not found"});
        }
    }catch(err){
        console.error("Error fetching user",err);
        res.status(500).json({message:"server error"});
    }
});
app.post("/register", async (req, res) => {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
        return res.status(400).json({ message: "All fields are required" });
    }
    try {
        const existingUser = await User.findOne({ username });
        if (existingUser) return res.status(400).json({ message: "Username already exists" });

        const hashedPassword = await bcrypt.hash(password, 8);
        const newUser = new User({ username, email, password: hashedPassword });
        await newUser.save();
        return res.status(201).json({ message: "User registered successfully" });
    } catch (err) {
        console.error("Error registering user:", err);
        res.status(500).json({ message: "Server error" });
    }
});


app.post("/add-user", async (req, res) => {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
        return res.status(400).json({ message: "All fields are required" });
    }
    try {
        const existingUser = await User.findOne({ username });
        if (existingUser) return res.status(400).json({ message: "Username already exists" });

        const hashedPassword = await bcrypt.hash(password, 8);
        const newUser = new User({ username, email, password: hashedPassword });
        await newUser.save();
        return res.status(201).json({ message: "Dashboard user added successfully" });
    } catch (err) {
        console.error("Error adding dashboard user:", err);
        res.status(500).json({ message: "Server error" });
    }
});


app.get("/dashboard/add-users", async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 5;
    const skip = (page - 1) * limit;

    try {
        const users = await User.find({}, { password: 0 }).skip(skip).limit(limit);
        const totalUsers = await User.countDocuments();
        const totalPages = Math.ceil(totalUsers / limit);

        res.json({ page, limit, totalUsers, totalPages, users });
    } catch (err) {
        console.error("Error fetching dashboard users:", err);
        res.status(500).json({ message: "Server error" });
    }
});
app.post("/login",async(req,res)=>{
    const {username,password,email}=req.body;
    if(!username || !password || !email){
        return res.status(400).json({message:"username,password and email are required"});
    }

    try{
        const user=await User.findOne({username}).exec();
        if(!user){
            return res.status(400).json({message:"Invalid username"});
        }
        if(user.email !== email){
            return res.status(400).json({message:"invalid email"});

        }
        const isMatch= await bcrypt.compare(password,user.password);
        if(!isMatch){
            return res.status(400).json({message:"Invalid password"});
        }
        console.log("DECODED",user);
         console.log("Token payload", {
            id: user._id,
            username: user.username,
            email: user.email
        });

        const { password: _, ...userWithoutPassword } = user.toObject();
        const token = jwt.sign(
            {id: user._id,username: user.username, email:user.email},
            process.env.JWT_SECRET,
            // {expiresIn:"3h"}
        ); 
        return res.status(200).json({message: "Login Succesful", user: userWithoutPassword,token});
    }
    catch(err){
        console.log("Error logging in",err);
        res.status(500).json({message:"server error"});
        }
});

app.put("/users/:username", async(req,res)=>{
    const { username } = req.params;
    const { newUsername,newEmail }= req.body;
    if(!newUsername || !newEmail){
        return res.status(400).json({message:"Both new username and email are required"});
    }
    try{
        const existingUser = await User.findOne({username:newUsername}).exec();
        if(existingUser && existingUser.username !==username){
        return res.status(400).json({message:"Username already exist"});
        }
        const updateUser= await User.findOneAndUpdate({username},{username:newUsername,email:newEmail},{new:true}).exec();
        if(!updateUser){
        return res.status(400).json({message:"user not found"});
        }
        const { password, ...userWithoutPassword } = updateUser.toObject();
        return res.json({message:"user updated succesfully",user: userWithoutPassword });
    }
    catch(err){
        res.status(500).json({message:"server error"});
    }
});
app.delete("/users/:username", async(req,res)=>{
    const {username}=req.params;
    try{
        const deleteduser = await User.findOneAndDelete({username});
        if(!deleteduser){
            return res.status(404).json({message:"user not found"});
        }
        return res.status(200).json({message:"User deleted successfully"})
    }catch(err){
        res.status(500).json({message:"server error"});
    }
});
app.listen(PORT,() => {
     console.log(`Server running at http://localhost:${PORT}`);
     console.log(`Swagger docs available at http://localhost:${PORT}/api-docs`);
});


