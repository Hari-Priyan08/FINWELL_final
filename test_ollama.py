
import ollama

# Check connection and available models
models = ollama.list()

print("Connected to Ollama successfully!")
print("\nAvailable models:")

for model in models.models:
    print("Model:", model.model)

# Test Gemma 3
print("\nTesting Gemma 3 4B...")

response = ollama.chat(
    model="gemma3:4b",
    messages=[
        {
            "role": "user",
            "content": "Introduce yourself as the AI assistant for FinWell AI."
        }
    ]
)

print("\nGemma Response:")
print(response.message.content)
