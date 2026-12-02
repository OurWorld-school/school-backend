const CommunativeResult = require("../models/CommulativeResult");
const PreNurseryCommulative = require("../models/PreNurseryCommulative");

const User = require("../models/User");

const router = require("express").Router();

// /registerin

router.post("/", async (req, res) => {
  const userId = req.body.user;
  const { year, term, user, classes, schoolName, subjects } = req.body;
  const schoolId = req.body.school;
  const modifyTerm = term.replace(/\s+/g, "_");
  const subjectScore = subjects.map((item) => ({
    subjectName: item.subjectName,
    total1stTermScore: item.total1stTermScore,
    total2ndTermScore: item.total2ndTermScore,
    total3rdTermScore: item.total3rdTermScore,
    totalScore: item.totalScore,
    totalAverage: parseFloat(Number(item.totalAverage).toFixed(2)),
    grade: item.grade,
    remark: item.remark,
  }));

  try {
    const ResultAlreadyExits = await CommunativeResult.findOne({
      year,
      term: modifyTerm,
      user: userId,
      classes,
      school: schoolId,
    });

    if (ResultAlreadyExits) {
      return res.status(409).json({ message: "User Result already Exits" });
    }

    // Create a new result document in the database with the Biology array containing total scores
    const newResult = new CommunativeResult({
      subjects: subjectScore,
      //   subjects: subjectObj.map((subject) => subject._id),
      user: userId,
      classes: classes,
      year: year,
      term: modifyTerm,
      schoolRegNumber: req.body.schoolRegNumber,
      TotalScore: req.body.TotalScore,
      TotalAverage: parseFloat(Number(req.body.TotalAverage).toFixed(2)),
      schoolName: req.body.schoolName,
      school: req.body.school,
      Position: req.body.Position ? String(req.body.Position).trim() : "",
      numberInClass: req.body.numberInClass,
      Remark: req.body.Remark,
      HmRemark: req.body.HmRemark,
      TotalGrade: req.body.TotalGrade,
      Signature: req.body.Signature,
      schoolName: req.body.schoolName,
    });
    await newResult.save();
    // Update the user's document with the new result ID

    await User.findByIdAndUpdate(userId, {
      $push: { results: newResult._id },
    });
    return res.status(201).json(newResult);
  } catch (error) {
    return res.status(500).json({ error: "Failed to save the result." });
  }
});
router.get("/", async (req, res) => {
  try {
    const results = await CommunativeResult.find({})
      .sort({ createdAt: -1 })
      .populate("subjects")

      .populate("user", [
        "firstName",
        "lastName",
        "schoolRegNumber",
        "currentClass",
        "passportPhoto",
      ])
      .populate("school", [
        "name",
        "address",
        "postalCode",
        "state",
        "city",
        "country",
        "phoneNumber",
        "schoolLogo",
        "schoolStamp",
      ]);

    res.json(results);
  } catch (err) {
    res.status(500).json(err);
  }
});
router.get("/:id", async (req, res) => {
  try {
    const result = await CommunativeResult.findById(req.params.id)
      .populate("subjects")

      .populate("user", [
        "firstName",
        "lastName",
        "schoolRegNumber",
        "currentClass",
        "passportPhoto",
      ])
      .populate("school", [
        "name",
        "address",
        "postalCode",
        "state",
        "city",
        "country",
        "phoneNumber",
        "schoolLogo",
      ]);
    res.status(200).json(result);
  } catch (err) {
    res.status(500).json(err);
  }
});

router.get("/results/:school/:classes/:user/:year/", async (req, res) => {
  try {
    const { user, year, classes, school } = req.params;

    // Use the parameters to query the database
    const results = await CommunativeResult.findOne({
      user,
      year,
      school,
      classes,
    })
      .populate("subjects")

      .populate("user", [
        "firstName",
        "lastName",
        "schoolRegNumber",
        "currentClass",
        "passportPhoto",
      ])
      .populate("school", [
        "name",
        "address",
        "postalCode",
        "state",
        "city",
        "country",
        "phoneNumber",
        "schoolLogo",
      ]);

    if (!results) {
      return res.status(404).json({ message: "Result not found" });
    }

    // Return the result as JSON
    res.json(results);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});
router.delete("/delete/:id", async (req, res) => {
  try {
    const result = await CommunativeResult.findByIdAndDelete(req.params.id);
    if (result) {
      res.status(200).json({ message: "This User result has been deleted" });
    } else {
      res.status(404).json({ message: "Result not found" });
    }
  } catch (error) {
    res.status(500).json(error);
  }
});
router.put("/update/:id", async (req, res) => {
  const { id } = req.params;
  const {
    year,
    term,
    classes,
    subjects,
    numberInClass,
    TotalGrade,
    Remark,
    HmRemark,
    schoolRegNumber,
    TotalScore,
    TotalAverage,
    Position,
  } = req.body;

  try {
    const subjectsMarks = await CommunativeResult.findById(id);

    if (!subjectsMarks) {
      return res.status(404).json({ message: "Class Subject not found" });
    }

    // Update cumulative result document
    if (numberInClass !== undefined) subjectsMarks.numberInClass = numberInClass;
    if (TotalGrade !== undefined) subjectsMarks.TotalGrade = TotalGrade;
    if (year !== undefined) subjectsMarks.year = year;
    if (term !== undefined) subjectsMarks.term = term;
    if (classes !== undefined) subjectsMarks.classes = classes;
    if (Remark !== undefined) subjectsMarks.Remark = Remark;
    if (HmRemark !== undefined) subjectsMarks.HmRemark = HmRemark;
    if (schoolRegNumber !== undefined) subjectsMarks.schoolRegNumber = schoolRegNumber;
    if (TotalScore !== undefined) subjectsMarks.TotalScore = TotalScore;
    if (TotalAverage !== undefined) subjectsMarks.TotalAverage = TotalAverage;
    if (Position !== undefined) {
      subjectsMarks.Position =
        typeof Position === "string" ? Position.trim() : Position;
    }
    if (subjects) {
      subjectsMarks.subjects = subjects;
    }
    await subjectsMarks.save();

    res.json({ message: "Subject Score updated successfully", subjectsMarks });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal Server Error" });
  }
});
router.put("/deactivateResultEdit", async (req, res) => {
  try {
    const { schoolName, classes, year, term } = req.body;

    // Update all records that match the criteria
    const result = await CommunativeResult.updateMany(
      { schoolName, classes, year, term },
      { $set: { deActivateResultEdith: true } },
    );

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: "Internal Server Error" });
  }
});
const handleUpdateSinglePosition = async (req, res) => {
  const { id } = req.params;
  const { Position, numberInClass } = req.body;

  try {
    const prenurseryresult = await CommunativeResult.findById(id);

    if (!prenurseryresult) {
      return res.status(404).json({ message: "Result not found" });
    }

    if (Position !== undefined) {
      prenurseryresult.Position =
        typeof Position === "string" ? Position.trim() : Position;
    }
    if (numberInClass !== undefined && numberInClass !== "") {
      prenurseryresult.numberInClass = numberInClass;
    }
    await prenurseryresult.save();

    res.json({ message: "Result Position updated successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to update" });
  }
};

router.put("/updateResultPosition/:id", handleUpdateSinglePosition);
router.put("/update-positions/:id", handleUpdateSinglePosition);
router.post("/update-positions", async (req, res) => {
  const { schoolName, classes, year, term } = req.body;

  try {
    const query = { schoolName, year, term };
    if (classes) {
      if (Array.isArray(classes)) {
        query.classes = { $in: classes };
      } else if (typeof classes === "string" && classes.endsWith("(All Arms)")) {
        const baseClass = classes.replace(/\s*\(All Arms\)$/i, "").trim().replace(/_/g, " ");
        query.classes = { $regex: new RegExp("^" + baseClass.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&'), "i") };
      } else {
        query.classes = { $regex: new RegExp("^" + String(classes).trim().replace(/_/g, " ").replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&'), "i") };
      }
    }

    const students = await CommunativeResult.find(query).sort({ TotalAverage: -1 });

    const totalStudentsInClass = students.length;

    for (let i = 0; i < students.length; i++) {
      let position = `${i + 1}${getOrdinalSuffix(i + 1)}`;
      students[i].Position = position;
      students[i].numberInClass = totalStudentsInClass;
      await students[i].save();
    }

    res.json({ message: "Positions and number in class updated successfully", students });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post("/update-positions-tie", async (req, res) => {
  const { schoolName, classes, year, term } = req.body;

  try {
    const query = { schoolName, year, term };
    if (classes) {
      if (Array.isArray(classes)) {
        query.classes = { $in: classes };
      } else if (typeof classes === "string" && classes.endsWith("(All Arms)")) {
        const baseClass = classes.replace(/\s*\(All Arms\)$/i, "").trim().replace(/_/g, " ");
        query.classes = { $regex: new RegExp("^" + baseClass.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&'), "i") };
      } else {
        query.classes = { $regex: new RegExp("^" + String(classes).trim().replace(/_/g, " ").replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&'), "i") };
      }
    }

    const students = await CommunativeResult.find(query).sort({ TotalAverage: -1 });

    const totalStudentsInClass = students.length;
    let position = 1;
    for (let i = 0; i < students.length; i++) {
      if (i > 0 && students[i].TotalAverage === students[i - 1].TotalAverage) {
        students[i].Position = students[i - 1].Position;
      } else {
        students[i].Position = `${position}${getOrdinalSuffix(position)}`;
      }

      students[i].numberInClass = totalStudentsInClass;
      await students[i].save();

      if (i > 0 && students[i].TotalAverage !== students[i - 1].TotalAverage) {
        position = i + 1;
      }
    }

    res.json({ message: "Positions and number in class updated successfully", students });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Function to get ordinal suffix (1st, 2nd, 3rd, etc.)
function getOrdinalSuffix(i) {
  const j = i % 10;
  const k = i % 100;
  if (j === 1 && k !== 11) {
    return "st";
  }
  if (j === 2 && k !== 12) {
    return "nd";
  }
  if (j === 3 && k !== 13) {
    return "rd";
  }
  return "th";
}

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const makeFlexibleRegex = (input) => {
  if (!input) return null;
  const parts = String(input).trim().split(/[\s_-]+/);
  const pattern = parts.map((p) => escapeRegex(p)).join("[\\s_-]*");
  return new RegExp("^\\s*" + pattern + "\\s*$", "i");
};

const buildCommulativeQuery = (target) => {
  const query = {};
  if (target.classes) {
    const classStr = String(target.classes).trim();
    if (classStr.toLowerCase().includes("pre")) {
      query.classes = { $regex: /pre[\s_-]*nursery/i };
    } else {
      query.classes = makeFlexibleRegex(classStr);
    }
  }
  if (target.term) {
    query.term = makeFlexibleRegex(target.term);
  }
  if (target.year) {
    query.year = makeFlexibleRegex(target.year);
  }
  if (target.school) {
    query.school = target.school;
  }
  if (target.schoolName) {
    query.schoolName = makeFlexibleRegex(target.schoolName);
  }
  return query;
};

const handleBulkDeleteCommulative = async (req, res) => {
  try {
    let targets = [];

    if (Array.isArray(req.body?.targets) && req.body.targets.length > 0) {
      targets = req.body.targets;
    } else if (req.body?.classes || req.query?.classes) {
      const classes = req.body?.classes || req.query?.classes;
      const term = req.body?.term || req.query?.term;
      const year = req.body?.year || req.query?.year;
      const school = req.body?.school || req.query?.school;
      const schoolName = req.body?.schoolName || req.query?.schoolName;
      targets = [{ classes, term, year, school, schoolName }];
    } else {
      targets = [
        {
          classes: "Pre-Nursery",
          term: "3rd term",
          year: "2025/2026",
          schoolName: "OUR WORLD INTERNATIONAL NURSERY & PRIMARY SCHOOL",
        },
      ];
    }

    const summaryDetails = {
      CommunativeResult: 0,
      PreNurseryCommulative: 0,
    };

    for (const target of targets) {
      const query = buildCommulativeQuery(target);
      if (Object.keys(query).length === 0) continue;

      // 1. CommunativeResult Model
      const matching1 = await CommunativeResult.find(query);
      if (matching1.length > 0) {
        const ids1 = matching1.map((d) => d._id);
        await User.updateMany({ results: { $in: ids1 } }, { $pull: { results: { $in: ids1 } } });
        const delRes1 = await CommunativeResult.deleteMany({ _id: { $in: ids1 } });
        summaryDetails.CommunativeResult += delRes1.deletedCount || 0;
      }

      // 2. PreNurseryCommulative Model
      const matching2 = await PreNurseryCommulative.find(query);
      if (matching2.length > 0) {
        const ids2 = matching2.map((d) => d._id);
        await User.updateMany({ prenurseryCommulative: { $in: ids2 } }, { $pull: { prenurseryCommulative: { $in: ids2 } } });
        const delRes2 = await PreNurseryCommulative.deleteMany({ _id: { $in: ids2 } });
        summaryDetails.PreNurseryCommulative += delRes2.deletedCount || 0;
      }
    }

    const totalDeleted = Object.values(summaryDetails).reduce((a, b) => a + b, 0);

    return res.status(200).json({
      success: true,
      message: "Specified cumulative results deleted successfully",
      summary: {
        totalDeleted,
        details: summaryDetails,
      },
      targetsProcessed: targets,
    });
  } catch (error) {
    console.error("Commulative Bulk Delete Error:", error);
    return res.status(500).json({ success: false, error: error.message });
  }
};

router.delete("/delete-specified-results", handleBulkDeleteCommulative);
router.post("/delete-specified-results", handleBulkDeleteCommulative);
router.delete("/delete-prenursery-3rd", handleBulkDeleteCommulative);
router.post("/delete-prenursery-3rd", handleBulkDeleteCommulative);

module.exports = router;
