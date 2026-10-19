
const multer = require('multer');
const path = require('path');

const storage = multer.memoryStorage();

const upload = multer({
    storage,

    limits: {
        fileSize: 100 * 1024 * 1024
    },

    fileFilter: (req, file, cb) => {
        const allowedExtensions = ['.csv', '.xlsx', '.xls'];

        const extension = path.extname(file.originalname).toLowerCase();

        if (!allowedExtensions.includes(extension)) {
            return cb(
                new Error('Only CSV, XLSX, and XLS files are allowed')
            );
        }

        cb(null, true);
    }
});

module.exports = upload;


module.exports = upload;

// const multer = require('multer');

// const storage = multer.memoryStorage();

// const upload = multer({
//     storage,

//     limits: {
//         fileSize: 10 * 1024 * 1024
//     },

//     fileFilter: (req, file, cb) => {

//         const allowedExtensions = [
//             '.csv',
//             '.xlsx',
//             '.xls'
//         ];

//         const extension =
//             file.originalname
//                 .toLowerCase()
//                 .slice(file.originalname.lastIndexOf('.'));

//         if (!allowedExtensions.includes(extension)) {
//             return cb(
//                 new Error(
//                     'Only CSV, XLSX, and XLS files are allowed'
//                 )
//             );
//         }

//         cb(null, true);
//     }
// });

// module.exports = upload;