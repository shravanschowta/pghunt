const Listing=require("../models/listing");
const mbxGeocoding = require('@mapbox/mapbox-sdk/services/geocoding');
const mapToken=process.env.MAP_TOKEN;
const geocodingClient = mapToken ? mbxGeocoding({ accessToken: mapToken }) : null;

module.exports.index=async (req, res) => {
    const allListings = await Listing.find({});
    res.render("listings/index.ejs", { allListings });
};

module.exports.renderNewForm=(req, res) => {
    res.render("listings/new.ejs");
}

module.exports.showListing=async (req, res) => {
    let { id } = req.params;
    const listing = await Listing.findById(id).populate({path:"reviews",populate:{path:"author"}}).populate("owner");
    if(!listing){
      req.flash("error","Listing does not exist");  
      return res.redirect("/listings");
    }
    res.render("listings/show.ejs", { listing });
}

module.exports.createListing=async (req, res,next) => {
    if (!geocodingClient) {
        req.flash("error", "Mapbox token is not configured");
        return res.redirect("/listings/new");
    }
    let response=await geocodingClient.forwardGeocode({
  query: req.body.listing.location,
  limit: 1
})
  .send()

    if (!response.body.features || !response.body.features.length) {
        req.flash("error", "Could not find coordinates for the given location");
        return res.redirect("/listings/new");
    }

    if (!req.file) {
        req.flash("error", "Please upload a listing image");
        return res.redirect("/listings/new");
    }

    let url=req.file.path;
    let filename=req.file.filename;
    const newListing = new Listing(req.body.listing);
    newListing.owner=req.user._id;
    newListing.image={url,filename};
    newListing.geometry=response.body.features[0].geometry;
    let savedListing=await newListing.save();
    console.log(savedListing);
    req.flash("success","New listing created");
    res.redirect("/listings");
}

module.exports.renderEditForm=async (req, res) => {
    let { id } = req.params;
    const listing = await Listing.findById(id);
    if(!listing){
      req.flash("error","Listing does not exist");  
      return res.redirect("/listings");
    }
    let originalImageUrl = listing.image && listing.image.url 
        ? listing.image.url 
        : "https://images.unsplash.com/photo-1507525428034-b723cf961d3e";
    originalImageUrl = originalImageUrl.replace("/upload", "/upload/w_250,h_150,c_fill");
    res.render("listings/edit.ejs", { listing, originalImageUrl });
}

module.exports.updateListing=async (req, res) => {
    let { id } = req.params;
    let listing = await Listing.findByIdAndUpdate(id, { ...req.body.listing });
    if (typeof req.file !== "undefined") {
        let url = req.file.path;
        let filename = req.file.filename;
        listing.image = { url, filename };
        await listing.save();
    }
    req.flash("success","Listing updated");
    res.redirect(`/listings/${id}`);
}

module.exports.destroyListing=async (req, res) => {
    let { id } = req.params;
    let deletedListing = await Listing.findByIdAndDelete(id);
    console.log(deletedListing);
    req.flash("success","Listing deleted");
    res.redirect("/listings");
}
