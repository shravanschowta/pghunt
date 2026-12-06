const mongoose=require("mongoose");
const Schema=mongoose.Schema;
const Review=require("./review.js");
const { listingSchema } = require("../schema.js");
const ListingSchema=new Schema({
    title:{
        type:String,
        required:true,
    },
    description:String,
    image:{
        url: {
            type: String,
            default: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e",
            set: (v) => v === "" ? "https://images.unsplash.com/photo-1507525428034-b723cf961d3e" : v,
        },
        filename: {
            type: String,
            default: "listingimage",
        }
    },  
    price:Number,
    location:String,
    country:String,
    reviews:[
        {
            type:Schema.Types.ObjectId,
            ref:"Review",
        },
    ],
    owner:{
        type:Schema.Types.ObjectId,
        ref:"User",
    },
    geometry:{
        type:{
            type:String,
            enum:["Point"],
            required:true,
        },
    coordinates:{
        type:[Number],
        required:true,
    }
}
});

ListingSchema.post("findOneAndDelete",async(listing)=>{
    if(listing){
    await Review.deleteMany({_id:{$in:listing.reviews}});
    }
});

const Listing=mongoose.model("Listing",ListingSchema);
module.exports=Listing;