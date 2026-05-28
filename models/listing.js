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
        default:"https://images.search.yahoo.com/search/images;_ylt=Awrg4lAYMf9pJgIAMU5XNyoA;_ylu=Y29sbwNncTEEcG9zAzEEdnRpZAMEc2VjA3BpdnM-?p=no+image+icon&fr2=piv-web&type=E210US885G0&fr=mcafee&imgurl=https%3A%2F%2Fcdn.vectorstock.com%2Fi%2F500p%2F19%2F58%2Fno-image-vector-30371958.jpg",
        type:String,
        set:(v)=>v===""?"https://images.search.yahoo.com/search/images;_ylt=Awrg4lAYMf9pJgIAMU5XNyoA;_ylu=Y29sbwNncTEEcG9zAzEEdnRpZAMEc2VjA3BpdnM-?p=no+image+icon&fr2=piv-web&type=E210US885G0&fr=mcafee&imgurl=https%3A%2F%2Fcdn.vectorstock.com%2Fi%2F500p%2F19%2F58%2Fno-image-vector-30371958.jpg":v,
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
});

ListingSchema.post("findOneAndDelete",async(listing)=>{
    if(listing){
    await Review.deleteMany({_id:{$in:listing.reviews}});
    }
});

const Listing=mongoose.model("Listing",ListingSchema);
module.exports=Listing;