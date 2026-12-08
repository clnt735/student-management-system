const Student = require('../models/Student');

const handleError = (res, error) => {
    if (error.code === 11000) {
        return res.status(409).json({
            message: 'A unique field value already exists.'
        });
    }
    if (error.name === 'ValidationError') {
        return res.status(400).json({ message: error.message });
    }
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
};

const createStudent = async (req, res) => {
    try {
        const student = await Student.create(req.body);
        return res.status(201).json({
            message: 'Student created successfully', student
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// PART 9 CHALLENGE - pagination: GET /students?page=1&limit=10
const getStudents = async (req, res) => {
    try {
        const page = req.query.page === undefined ? 1 : Number(req.query.page);
        const limit = req.query.limit === undefined ? 10 : Number(req.query.limit);

        if (!Number.isInteger(page) || page < 1 ||
            !Number.isInteger(limit) || limit < 1 || limit > 100) {
            return res.status(400).json({
                message: 'page must be a whole number >= 1 and limit a whole number from 1 to 100.'
            });
        }

        const skip = (page - 1) * limit;

        const [students, totalRecords] = await Promise.all([
            Student.find().sort({ _id: 1 }).skip(skip).limit(limit),
            Student.countDocuments()
        ]);

        return res.status(200).json({
            page,
            limit,
            totalRecords,
            count: students.length,
            students
        });
    } catch (error) {
        return handleError(res, error);
    }
};

const getStudentById = async (req, res) => {
    try {
        const student = await Student.findById(req.params.id);
        if (!student) {
            return res.status(404).json({ message: 'Student not found' });
        }
        return res.status(200).json(student);
    } catch (error) {
        return handleError(res, error);
    }
};

const updateStudent = async (req, res) => {
    try {
        const student = await Student.findByIdAndUpdate(
            req.params.id,
            { $set: req.body },
            { returnDocument: 'after', runValidators: true }
        );
        if (!student) {
            return res.status(404).json({ message: 'Student not found' });
        }
        return res.status(200).json({
            message: 'Student updated successfully', student
        });
    } catch (error) {
        return handleError(res, error);
    }
};

const deleteStudent = async (req, res) => {
    try {
        const student = await Student.findByIdAndDelete(req.params.id);
        if (!student) {
            return res.status(404).json({ message: 'Student not found' });
        }
        return res.status(200).json({
            message: 'Student deleted successfully'
        });
    } catch (error) {
        return handleError(res, error);
    }
};



//OPTIONAL BONUS TASKS (A,B,C)
const getStudentsByCourse = async (req, res) => {
    try {
        const students = await Student.find({ course: req.params.course });
        return res.status(200).json({ count: students.length, students });
    } catch (error) {
        return handleError(res, error);
    }
};

const getStudentsByYear = async (req, res) => {
    try {
        const year = Number(req.params.year);
        if (!Number.isInteger(year) || year < 1 || year > 5) {
            return res.status(400).json({
                message: 'Year must be a whole number from 1 to 5.'
            });
        }
        const students = await Student.find({ year });
        return res.status(200).json({ count: students.length, students });
    } catch (error) {
        return handleError(res, error);
    }
};

module.exports = {
    createStudent, getStudents, getStudentById,
    updateStudent, deleteStudent,
    getStudentsByCourse, getStudentsByYear
};