const express = require('express');
const cors = require('cors');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const supabase = require('./supabaseClient'); // No .js extension needed in CommonJS
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(cors());

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// --- TASK: GEMINI API ---
app.post('/ask-gemini', async (req, res) => {
  try {
    const { prompt } = req.body;
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const result = await model.generateContent(prompt);
    
    if (!result.response) throw new Error("Empty response from Gemini");

    const text = result.response.text();
    res.json({ text });
  } catch (error) {
    console.error("GEMINI ERROR:", error);
    res.status(500).json({ error: "Internal Server Error", details: error.message });
  }
});

// --- TASK C: DATABASE CRUD (Interview_Tests) ---

// 1. CREATE - 201 Created
app.post('/api/tests', async (req, res) => {
  const { name, field_1, field_2, field_3 } = req.body;

  // Validation
  if (typeof field_1 !== 'object' || field_1 === null) {
    return res.status(400).json({ error: 'field_1 must be a valid JSON object' });
  }
  if (isNaN(Number(field_2))) {
    return res.status(400).json({ error: 'field_2 must be numeric' });
  }
  if (typeof field_3 !== 'boolean') {
    return res.status(400).json({ error: 'field_3 must be boolean' });
  }

  const { data, error } = await supabase
    .from('Interview_Tests')
    .insert([{ name, field_1, field_2, field_3 }])
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data);
});

// 2. READ - Includes Query Filter (e.g., /api/tests?active=true)
app.get('/api/tests', async (req, res) => {
  let query = supabase.from('Interview_Tests').select('*');

  // Demonstrate query filter logic
  if (req.query.active) {
    query = query.eq('field_3', req.query.active === 'true');
  }

  const { data, error } = await query;

  if (error) return res.status(500).json({ error: error.message });
  res.status(200).json(data);
});

// 3. UPDATE - 200 OK
app.patch('/api/tests/:id', async (req, res) => {
  const { id } = req.params;
  
  const { data, error } = await supabase
    .from('Interview_Tests')
    .update(req.body)
    .eq('id', id)
    .select();

  if (error) return res.status(400).json({ error: error.message });
  res.status(200).json(data);
});

// 4. DELETE - 204 No Content
app.delete('/api/tests/:id', async (req, res) => {
  const { id } = req.params;

  const { error } = await supabase
    .from('Interview_Tests')
    .delete()
    .eq('id', id);

  if (error) return res.status(500).json({ error: error.message });
  res.status(204).send();
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));