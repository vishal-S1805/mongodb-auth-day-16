app.put('/tasks/:id', async (req, res) => {
    const { id } = req.params;
    const { title } = req.body;
    
    const updatedTask = await Task.findByIdAndUpdate(id, { title }, { new: true });
    res.json(updatedTask);
});

const taskSchema = new mongoose.Schema({
    title: String,
    category: {
        type: String,
        enum: ['Work', 'Personal', 'Urgent'],
        default: 'Personal'
    },
});


const taskSchema = new mongoose.Schema({
    title: String,
    category: {
        type: String,
        enum: ['Work', 'Personal', 'Urgent'],
        default: 'Personal'
    },
    // ... rest of your schema
});