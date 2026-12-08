require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { ipKeyGenerator } = require('express-rate-limit');
const compression = require('compression');

const connectDB = require('./config/db');
const Student = require('./models/Student');
const studentRoutes = require('./routes/studentRoutes');
const authRoutes = require('./routes/authRoutes');

const logRequests = require('./middleware/logger');
const authMiddleware = require('./middleware/authMiddleware'); // JWT
const authenticateUser = require('./middleware/auth');         // old library auth
const checkRole = require('./middleware/role');
const errorHandler = require('./middleware/errorHandler');

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 3443;

// ---------- Rate limiter (defined BEFORE it is used) ----------
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    // Count by the visitor's real address behind Render's proxies
    keyGenerator: (req) => ipKeyGenerator(req.headers['cf-connecting-ip'] || req.ip),
    message: { message: 'Too many requests. Please try again later.' }
});

// ---------- Global middleware ----------
app.use(helmet());
app.use(compression());
app.use(express.json());
app.use(logRequests);
app.set('view engine', 'ejs');

// ---------- Public demo token endpoint ----------
app.use('/auth', authRoutes);

// ---------- Health check (public) ----------
app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'OK',
        message: 'Student Management API is running.'
    });
});

// Library Data Array
let library = [
    {
        id: 1,
        title: 'Bible',
        author: 'Various',
        category: 'Religion',
        publicationYear: 1611,
        availability: true,
    },
    {
        id: 2,
        title: 'Book of Vishanti',
        author: 'Marc Mendoza',
        category: 'Fiction',
        publicationYear: 1925,
        availability: true,
    },
];

// ACTIVITY 8 – PASS SERVER DATA TO EJS
app.get('/', (req, res) => {
    const student = {
        name: 'Juan Dela Cruz',
        course: 'BSIT',
        year: 1
    };
    res.render('index', { student });
});

// FINAL CHALLENGE - Dashboard Route
app.get('/dashboard', (req, res) => {
    const student = {
        name: 'Juan Dela Cruz',
        course: 'BSIT',
        year: 1
    };

    const studentsList = [
        { id: 1, name: 'John Doe', course: 'BSIT' },
        { id: 2, name: 'Jane Smith', course: 'BSIT' }
    ];

    res.render('dashboard', {
        student,
        totalStudents: studentsList.length
    });
});

// Test Error Handler
app.get('/test-error', (req, res, next) => {
    next(new Error('Test Error'));
});

// GET /authors - Display actual array of author names
app.get('/authors', authenticateUser, checkRole, (req, res) => {
    const authors = library.map((book) => book.author);
    res.json(authors);
});

// GET /about - Library information
app.get('/about', (req, res) => {
    res.send('hello');
});

// GET /contact - Contact information
app.get('/contact', (req, res) => {
    res.json({
        address: '123 AsawaNiMarie',
        phone: '(02) 8123-4567'
    });
});

// GET /books - View all book objects
app.get('/books', authenticateUser, (req, res) => {
    res.json(library);
});

// GET /books/:id - View a specific book object by ID
app.get('/books/:id', (req, res) => {
    const bookId = parseInt(req.params.id, 10);
    const book = library.find((b) => b.id === bookId);
    if (book) {
        res.json(book);
    } else {
        res.status(404).json({ message: 'Book not found' });
    }
});

// POST /books - Add a new book
app.post('/books', (req, res) => {
    const { title, author, category, publicationYear, availability } = req.body;

    const newBook = {
        id: library.length > 0 ? Math.max(...library.map((b) => b.id)) + 1 : 1,
        title,
        author,
        category,
        publicationYear,
        availability,
    };

    library.push(newBook);
    res.status(201).json({ message: 'Book added successfully', book: newBook });
});

// PUT /books/:id - Update a book
app.put('/books/:id', (req, res) => {
    const bookId = parseInt(req.params.id, 10);
    const bookIndex = library.findIndex((b) => b.id === bookId);

    if (bookIndex !== -1) {
        library[bookIndex] = { ...library[bookIndex], ...req.body, id: bookId };
        res.json({ message: 'Book updated successfully', book: library[bookIndex] });
    } else {
        res.status(404).json({ message: 'Book not found' });
    }
});

// DELETE /books/:id - Delete a book
app.delete('/books/:id', authenticateUser, checkRole, (req, res) => {
    const bookId = parseInt(req.params.id, 10);
    const bookIndex = library.findIndex((b) => b.id === bookId);

    if (bookIndex !== -1) {
        const [deletedBook] = library.splice(bookIndex, 1);
        res.json({ message: 'Book deleted successfully', book: deletedBook });
    } else {
        res.status(404).json({ message: 'Book not found' });
    }
});

app.get('/test-db', (req, res) => {
    const connected = mongoose.connection.readyState === 1;
    res.status(connected ? 200 : 503).json({
        database: mongoose.connection.name || null,
        connected
    });
});


// Worksheet 4 EJS page - local demo only
if (process.env.ENABLE_STUDENT_VIEW === 'true') {
    app.get('/students/view', async (req, res, next) => {
        try {
            const students = await Student.find().lean();
            res.render('students', { students });
        } catch (error) {
            next(error);
        }
    });
}

// ---------- Protected Student API ----------
// Flow: Helmet -> Compression -> rate limiter -> JWT check -> student routes (cache)
app.use('/students', apiLimiter, authMiddleware, studentRoutes);

app.use(errorHandler);

const startServer = async () => {
    try {
        await connectDB();
        await Student.init(); // Wait for model indexes in this lab.
        app.listen(PORT, () => {
            console.log(`Server running at http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error('Startup failed:', error.message);
        process.exit(1);
    }
};

startServer();