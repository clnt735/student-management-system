const express = require('express');
const router = express.Router();
const adminMiddleware = require('../middleware/adminMiddleware');
const { cacheStudents, clearStudentCache } = require('../middleware/studentCache');

const {
    createStudent, getStudents, getStudentById,
    updateStudent, deleteStudent,
    getStudentsByCourse, getStudentsByYear //OPTIONAL BONUS TASKS (A,B,C)
} = require('../controllers/studentController');
const validateStudent = require('../middleware/validateStudent');

router.param('id', (req, res, next, id) => {
    if (!/^[a-fA-F0-9]{24}$/.test(id)) {
        return res.status(400).json({ message: 'Invalid student ID' });
    }
    next();
});

// List (cached) and create (invalidates cache)
router.get('/', cacheStudents, getStudents);
router.post('/', validateStudent, clearStudentCache, createStudent);

router.get('/course/:course', getStudentsByCourse); //OPTIONAL BONUS TASKS (A,B,C)
router.get('/year/:year', getStudentsByYear);       //OPTIONAL BONUS TASKS (A,B,C)

// Single student, update and delete (both invalidate cache)
router.get('/:id', getStudentById);
router.put('/:id', validateStudent, clearStudentCache, updateStudent);
router.delete('/:id', adminMiddleware, clearStudentCache, deleteStudent);

module.exports = router;