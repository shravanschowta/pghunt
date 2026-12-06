if (process.env.NODE_ENV !== "production" && process.env.NODE_ENV !== "PRODUCTION") {
    require("dotenv").config();
}

const express = require("express");
const app = express();
const mongoose = require("mongoose");
const Listing = require("./models/listing.js");
const path = require("path");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");

const dbUrl = process.env.ATLASDB_URL;

const wrapAsync = require("./utils/wrapAsync.js");
const ExpressError = require("./utils/ExpressError.js");
const { listingSchema, reviewSchema } = require("./schema.js");
const Review = require("./models/review.js");

const listingRouter = require("./routes/listing.js");
const reviewRouter = require("./routes/review.js");
const userRouter = require("./routes/user.js");

const session = require("express-session");
const MongoStore = require("connect-mongo").default || require("connect-mongo");
const flash = require("connect-flash");

const passport = require("passport");
const LocalStrategy = require("passport-local");
const User = require("./models/user.js");

main()
    .then(() => {
        console.log("connected");
    })
    .catch((err) => {
        console.log(err);
    });

async function main() {
    if (!dbUrl) {
        throw new Error("ATLASDB_URL environment variable is not set");
    }
    if (process.env.NODE_ENV !== "production" && process.env.NODE_ENV !== "PRODUCTION") {
        const dns = require("dns");
        dns.setServers(["1.1.1.1", "8.8.8.8"]);
    }
    await mongoose.connect(dbUrl);
}

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.urlencoded({ extended: true }));
app.use(methodOverride("_method"));
app.engine("ejs", ejsMate);
app.use(express.static(path.join(__dirname, "/public")));

const sessionSecret = process.env.SECRET || "mysupersecretcode";

let store;
if (dbUrl) {
    store = MongoStore.create({
        mongoUrl: dbUrl,
        crypto: {
            secret: sessionSecret,
        },
        touchAfter: 24 * 3600,
    });

    store.on("error", (err) => {
        console.log("ERROR IN MONGO", err);
    });
} else {
    console.warn("ATLASDB_URL is not set; falling back to in-memory session store");
}

const sessionOptions = {
    ...(store ? { store } : {}),
    secret: sessionSecret,
    resave: false,
    saveUninitialized: true,
    cookie: {
        expires: Date.now() + 7 * 24 * 60 * 60 * 1000,
        maxAge: 7 * 24 * 60 * 60 * 1000,
        httpOnly: true,
    },
};

app.use(session(sessionOptions));
app.use(flash());

app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate()));

passport.serializeUser(User.serializeUser()); //store user info in session
passport.deserializeUser(User.deserializeUser());

app.use((req, res, next) => {
    res.locals.success = req.flash("success");
    res.locals.error = req.flash("error");
    res.locals.currUser = req.user;
    next();
});

app.get("/", (req, res) => {
    res.redirect("/listings");
});

app.use("/listings", listingRouter);
app.use("/listings/:id/reviews", reviewRouter);
app.use("/", userRouter);

app.all("*splat", (req, res, next) => {
    next(new ExpressError(404, "page not found!!"));
});

app.use((err, req, res, next) => {
    let { statusCode = 500, message = "something went wrong!" } = err;
    res.status(statusCode).render("error.ejs", { message });
});

const port = process.env.PORT || 8080;
app.listen(port, () => {
    console.log(`listening on port ${port}`);
});
