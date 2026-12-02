const Result = require("../models/Result");
const SubjectMarks = require("../models/SubjectMarks");
const User = require("../models/User");

const router = require("express").Router();

// /registerin

router.post("/", async (req, res) => {
  const userId = req.body.user;
  const { year, term, user, classes, schoolName } = req.body;
  const schoolId = req.body.school;
  const modifyTerm = term.replace(/\s+/g, "_");
  // Assuming the request body contains the Biology data as an array of test and exam objects
  // const subjectId = await subjects.map((item) => ({
  //   subject: item.subject,
  // }));
  // const modifyClass = class.replace(/\s+/g, "-");
  // Calculate the total score for each entry in the Biology array

  try {
    const ResultAlreadyExits = await Result.findOne({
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
    const newResult = new Result({
      subjects: req.body.subjects,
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
    const results = await Result.find({})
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
        "schoolStamp",
      ]);

    res.json(results);
  } catch (err) {
    res.status(500).json(err);
  }
});
router.get("/:id", async (req, res) => {
  try {
    const result = await Result.findById(req.params.id)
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
    res.status(200).json(result);
  } catch (err) {
    res.status(500).json(err);
  }
});

router.get("/results/:school/:classes/:user/:year/:term/", async (req, res) => {
  try {
    const { user, year, term, classes, school } = req.params;

    // Use the parameters to query the database
    const results = await Result.findOne({
      user,
      year,
      school,
      classes,
      term,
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
        "schoolStamp",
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
    const result = await Result.findByIdAndDelete(req.params.id);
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
    TotalScore,
    TotalAverage,
    numberInClass,
    TotalGrade,
    Remark,
    HmRemark,
    schoolRegNumber,
    Position,
  } = req.body;
  const modifyTerm = term ? term.replace(/\s+/g, "_") : undefined;
  try {
    const subjectsMarks = await Result.findById(id);

    if (!subjectsMarks) {
      return res.status(404).json({ message: "Class Subject not found" });
    }

    // Update the user's current class
    subjectsMarks.numberInClass = numberInClass || subjectsMarks.numberInClass;
    subjectsMarks.TotalScore = TotalScore || subjectsMarks.TotalScore;
    subjectsMarks.TotalAverage = TotalAverage
      ? parseFloat(Number(TotalAverage).toFixed(2))
      : subjectsMarks.TotalAverage;
    subjectsMarks.TotalGrade = TotalGrade || subjectsMarks.TotalGrade;
    subjectsMarks.year = year || subjectsMarks.year;
    subjectsMarks.term = modifyTerm || subjectsMarks.term;
    subjectsMarks.Remark = Remark || subjectsMarks.Remark;
    subjectsMarks.HmRemark = HmRemark || subjectsMarks.HmRemark;
    subjectsMarks.schoolRegNumber =
      schoolRegNumber || subjectsMarks.schoolRegNumber;
    if (Position !== undefined) {
      subjectsMarks.Position =
        typeof Position === "string" ? Position.trim() : Position;
    }
    await subjectsMarks.save();

    res.json({ message: "Subject Score updated successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal Server Error" });
  }
});
router.put("/deactivateResultEdit", async (req, res) => {
  try {
    const { schoolName, classes, year, term } = req.body;
    const modifyTerm = term.replace(/\s+/g, "_");
    // Update all records that match the criteria
    const result = await Result.updateMany(
      { schoolName, classes, year, modifyTerm },
      { $set: { deActivateResultEdith: true } }
    );

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: "Internal Server Error" });
  }
});
router.put("/updateResultPosition/:id", async (req, res) => {
  const { id } = req.params;
  const { Position } = req.body;

  try {
    const prenurseryresult = await Result.findById(id);

    if (!prenurseryresult) {
      return res.status(404).json({ message: "Result not found" });
    }

    // Update position (empty string clears it so Position stays optional)
    if (Position !== undefined) {
      prenurseryresult.Position =
        typeof Position === "string" ? Position.trim() : Position;
    }
    await prenurseryresult.save();

    res.json({ message: "Result Position updated successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to update" });
  }
});
///////Asign position Automatically

router.post("/update-positions-tie", async (req, res) => {
  const { schoolName, classes, year, term } = req.body;

  try {
    // Fetch and sort students
    const students = await Result.find({
      schoolName,
      classes,
      year,
      term,
    }).sort({ TotalAverage: -1 });

    if (!students.length) {
      return res
        .status(404)
        .json({ message: "No students found for criteria" });
    }

    let position = 1; // current position number
    let prevAverage = null; // track previous student's average
    let tieCount = 0; // number of tied students for last position

    for (let i = 0; i < students.length; i++) {
      const currentAverage = Number(students[i].TotalAverage);

      if (prevAverage !== null && currentAverage === prevAverage) {
        // Same score as previous student → same position
        students[i].Position = students[i - 1].Position;
        tieCount++;
      } else {
        // Different score → move position forward by number of tied students
        position += tieCount;
        students[i].Position = `${position}${getOrdinalSuffix(position)}`;
        tieCount = 1; // reset tie count
      }

      prevAverage = currentAverage;
      await students[i].save();
    }

    res.json({ message: "Positions updated successfully", students });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Helper
function getOrdinalSuffix(i) {
  const j = i % 10,
    k = i % 100;
  if (j === 1 && k !== 11) return "st";
  if (j === 2 && k !== 12) return "nd";
  if (j === 3 && k !== 13) return "rd";
  return "th";
}

router.delete("delete/:id", async (req, res) => {
  try {
    const result = await Result.findByIdAndDelete(req.params.id);

    if (!result) {
      return res.status(404).json({ message: "result not found" });
    }

    return res.status(200).json({
      message: "result deleted successfully",
      deleted: result,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const makeFlexibleRegex = (input) => {
  if (!input) return null;
  const parts = String(input).trim().split(/[\s_-]+/);
  const pattern = parts.map((p) => escapeRegex(p)).join("[\\s_-]*");
  return new RegExp("^\\s*" + pattern + "\\s*$", "i");
};

const buildTargetQuery = (target) => {
  const query = {};
  if (target.classes) {
    query.classes = makeFlexibleRegex(target.classes);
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

const handleBulkDelete = async (req, res) => {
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
        { classes: "Basic 2" },
        { classes: "Basic 3 unity", term: "3rd term", year: "2025/2026" },
        { classes: "Basic 3 success", term: "3rd term", year: "2025/2026" },
        { classes: "Basic 3", term: "3rd term", year: "2025/2026" },
        { classes: "Basic 4", term: "3rd term", year: "2025/2026" },
        { classes: "Basic 5", term: "3rd term", year: "2025/2026" },
      ];
    }

    const summaryDetails = {
      Result: 0,
    };

    for (const target of targets) {
      const query = buildTargetQuery(target);
      if (Object.keys(query).length === 0) continue;

      // Delete ONLY from Result model (keeping SubjectMarks 100% untouched and safe)
      const matchingResults = await Result.find(query);
      if (matchingResults.length > 0) {
        const resultIds = matchingResults.map((r) => r._id);

        await User.updateMany({ results: { $in: resultIds } }, { $pull: { results: { $in: resultIds } } });
        const deletedRes = await Result.deleteMany({ _id: { $in: resultIds } });
        summaryDetails.Result += deletedRes.deletedCount || 0;
      }
    }

    const totalDeleted = Object.values(summaryDetails).reduce((a, b) => a + b, 0);

    return res.status(200).json({
      success: true,
      message: "Specified results deleted successfully",
      summary: {
        totalDeleted,
        details: summaryDetails,
      },
      targetsProcessed: targets,
    });
  } catch (error) {
    console.error("Bulk Delete Error:", error);
    return res.status(500).json({ success: false, error: error.message });
  }
};

router.delete("/delete-specified-results", handleBulkDelete);
router.post("/delete-specified-results", handleBulkDelete);

module.exports = router;
