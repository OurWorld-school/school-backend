const mongoose = require("mongoose");
const config = require("config");

const CommunativeResult = require("./models/CommulativeResult");
const PreNurseryCommulative = require("./models/PreNurseryCommulative");

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const makeFlexibleRegex = (input) => {
  if (!input) return null;
  const parts = String(input).trim().split(/[\s_-]+/);
  const pattern = parts.map((p) => escapeRegex(p)).join("[\\s_-]*");
  return new RegExp("^\\s*" + pattern + "\\s*$", "i");
};

async function testFast() {
  try {
    const db = config.get("mongoURI");
    await mongoose.connect(db, { useNewUrlParser: true, useUnifiedTopology: true });

    const query = {
      classes: { $regex: /pre[\s_-]*nursery/i },
      term: makeFlexibleRegex("3rd term"),
      year: makeFlexibleRegex("2025/2026")
    };

    const count1 = await CommunativeResult.countDocuments(query);
    console.log(`CommunativeResult 3rd term Pre-Nursery matches: ${count1}`);

    const count2 = await PreNurseryCommulative.countDocuments(query);
    console.log(`PreNurseryCommulative 3rd term Pre-Nursery matches: ${count2}`);

    process.exit(0);
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
}

testFast();
