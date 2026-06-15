const mongoose = require('mongoose');
const uri = 'mongodb://127.0.0.1:27017/clinic'; // guess default uri
mongoose.connect(uri).then(async () => {
    const coll = mongoose.connection.collection('labrequests');
    const duplicates = await coll.aggregate([
        { $match: { importedId: { $ne: null } } },
        { $group: { _id: '$importedId', count: { $sum: 1 }, docs: { $push: '$_id' } } },
        { $match: { count: { $gt: 1 } } }
    ]).toArray();
    console.log('Found duplicate groups:', duplicates.length);
    for (const group of duplicates) {
        const [keep, ...remove] = group.docs;
        await coll.deleteMany({ _id: { $in: remove } });
    }
    console.log('Cleaned up duplicates.');
    
    // Now set index
    await coll.createIndex({ importedId: 1 }, { unique: true, sparse: true });
    console.log('Unique index created.');
    process.exit(0);
}).catch(console.error);
