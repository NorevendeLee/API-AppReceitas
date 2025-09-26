import { useEffect, useState } from "react";
import "./App.css";
import { ptBR } from "./translation";

interface Recipe {
  id: number;
  name: string;
  image: string;
  cuisine: string;
  prepTimeMinutes: number;
  cookTimeMinutes: number;
  servings: number;
  caloriesPerServing: number;
  rating: number;
  difficulty: string;
  ingredients: string[];
  instructions: string[];
}

// Cache de tradução
const translationCache: { [key: string]: string } = {};

async function translate(text: string, target = "pt"): Promise<string> {
  if (translationCache[text]) return translationCache[text];
  if (!text || !isNaN(Number(text))) return text;

  try {
    const res = await fetch("https://de.libretranslate.com/translate", {
      method: "POST",
      body: JSON.stringify({
        q: text,
        source: "auto",
        target,
        format: "text",
        alternatives: 3,
        api_key: ""
      }),
      headers: { "Content-Type": "application/json" },
    });
    const data = await res.json();
    const translatedText = data.translatedText || text;
    translationCache[text] = translatedText;
    return translatedText;
  } catch (err) {
    console.error("Erro ao traduzir:", err);
    return text;
  }
}

export default function App() {
  const [allRecipes, setAllRecipes] = useState<Recipe[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [translatedRecipe, setTranslatedRecipe] = useState<Recipe | null>(null);
  const [isTranslatingDetails, setIsTranslatingDetails] = useState(false);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<keyof Recipe>("name");
  const [order, setOrder] = useState<"asc" | "desc">("asc");
  const [skip, setSkip] = useState(0);
  const [showOrder, setShowOrder] = useState(false);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const limit = 6;

  // Traduz todas as receitas da lista
  const translatePageRecipes = async (recipes: Recipe[]) => {
    return Promise.all(
      recipes.map(async (r) => ({
        ...r,
        name: await translate(r.name),
        cuisine: await translate(r.cuisine),
        difficulty: await translate(r.difficulty),
      }))
    );
  };

  // Fetch inicial
  useEffect(() => {
    const fetchRecipes = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("https://dummyjson.com/recipes?limit=100");
        if (!res.ok) throw new Error("Erro ao buscar receitas");
        const data = await res.json();
        setAllRecipes(data.recipes);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchRecipes();
  }, []);

  // Filtrar, ordenar e traduzir para exibir na tela
  useEffect(() => {
    if (allRecipes.length === 0) return;

    const processRecipes = async () => {
      setLoading(true);
      try {
        const translated = await translatePageRecipes(allRecipes);
        let filtered = translated;

        if (search) {
          const lowerSearch = search.toLowerCase();
          filtered = filtered.filter((r) =>
            r.name.toLowerCase().includes(lowerSearch)
          );
        }

        filtered.sort((a: any, b: any) => {
          const valA = a[sortBy];
          const valB = b[sortBy];
          if (typeof valA === "number") {
            return order === "asc" ? valA - valB : valB - valA;
          }
          return order === "asc"
            ? String(valA).localeCompare(String(valB))
            : String(valB).localeCompare(String(valA));
        });

        setRecipes(filtered);
        setTotal(filtered.length);
      } catch (err) {
        setError("Erro ao processar receitas");
      } finally {
        setLoading(false);
      }
    };

    processRecipes();
  }, [allRecipes, search, sortBy, order]);

  // Selecionar e traduzir detalhes
  const handleSelectRecipe = async (recipe: Recipe) => {
    setSelectedRecipe(recipe);
    setTranslatedRecipe(null);
    setIsTranslatingDetails(true);

    try {
      const [name, cuisine, difficulty, ingredients, instructions] = await Promise.all([
        translate(recipe.name),
        translate(recipe.cuisine),
        translate(recipe.difficulty),
        Promise.all(recipe.ingredients.map((i) => translate(i))),
        Promise.all(recipe.instructions.map((i) => translate(i))),
      ]);

      setTranslatedRecipe({
        ...recipe,
        name,
        cuisine,
        difficulty,
        ingredients,
        instructions,
      });
    } catch (err) {
      setError("Erro ao traduzir detalhes da receita");
    } finally {
      setIsTranslatingDetails(false);
    }
  };

  const handleNext = () => setSkip((prev) => prev + limit);
  const handlePrev = () => setSkip((prev) => Math.max(prev - limit, 0));

  const getOrderOptions = () =>
    sortBy === "name" ? [ptBR.ascending, ptBR.descending] : [ptBR.lower, ptBR.higher];

  return selectedRecipe ? (
    <div className="detail-container">
      <button
        onClick={() => {
          setSelectedRecipe(null);
          setTranslatedRecipe(null);
        }}
      >
        {ptBR.back}
      </button>

      <h2>{translatedRecipe?.name || selectedRecipe.name}</h2>
      <img
        src={selectedRecipe.image}
        alt={translatedRecipe?.name || selectedRecipe.name}
      />
      <p>
        <strong>{ptBR.cuisine}:</strong>{" "}
        {translatedRecipe?.cuisine || selectedRecipe.cuisine}
      </p>
      <p>
        <strong>{ptBR.prepTime}:</strong> {selectedRecipe.prepTimeMinutes} min
      </p>
      <p>
        <strong>{ptBR.cookTime}:</strong> {selectedRecipe.cookTimeMinutes} min
      </p>
      <p>
        <strong>{ptBR.servings}:</strong> {selectedRecipe.servings}
      </p>
      <p>
        <strong>{ptBR.kcal}:</strong> {selectedRecipe.caloriesPerServing}
      </p>
      <p>
        <strong>{ptBR.rating}:</strong> {selectedRecipe.rating}
      </p>
      <p>
        <strong>{ptBR.difficulty}:</strong>{" "}
        {translatedRecipe?.difficulty || selectedRecipe.difficulty}
      </p>

      <h3>{ptBR.ingredients}</h3>
      {isTranslatingDetails ? (
        <p>Traduzindo ingredientes...</p>
      ) : (
        <ul>
          {(translatedRecipe?.ingredients || selectedRecipe.ingredients).map((ing, i) => (
            <li key={i}>{ing}</li>
          ))}
        </ul>
      )}

      <h3>{ptBR.instructions}</h3>
      {isTranslatingDetails ? (
        <p>Traduzindo instruções...</p>
      ) : (
        <ol>
          {(translatedRecipe?.instructions || selectedRecipe.instructions).map((inst, i) => (
            <li key={i}>{inst}</li>
          ))}
        </ol>
      )}
    </div>
  ) : (
    <div className="app-container">
      <h1>{ptBR.title}</h1>

      <div className="controls">
        <input
          type="text"
          placeholder={ptBR.searchPlaceholder}
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setSkip(0);
          }}
        />

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as keyof Recipe)}
        >
          <option value="name">{ptBR.sortByName}</option>
          <option value="rating">{ptBR.sortByRating}</option>
          <option value="caloriesPerServing">{ptBR.sortByCalories}</option>
        </select>

        <div className="order-filter">
          <button onClick={() => setShowOrder(!showOrder)}>
            {ptBR.order} {order === "asc" ? getOrderOptions()[0] : getOrderOptions()[1]} ▼
          </button>
          {showOrder && (
            <ul className="order-options">
              <li
                onClick={() => {
                  setOrder("asc");
                  setShowOrder(false);
                }}
              >
                {getOrderOptions()[0]}
              </li>
              <li
                onClick={() => {
                  setOrder("desc");
                  setShowOrder(false);
                }}
              >
                {getOrderOptions()[1]}
              </li>
            </ul>
          )}
        </div>
      </div>

      {loading && <p>{ptBR.loading}</p>}
      {error && <p style={{ color: "red" }}>{error}</p>}

      <div className="grid">
        {recipes.slice(skip, skip + limit).map((r) => (
          <div key={r.id} className="card" onClick={() => handleSelectRecipe(r)}>
            <img src={r.image} alt={r.name} />
            <h2>{r.name}</h2>
            <p>{r.cuisine}</p>
            <p>
              ⏱ {ptBR.prepTime} {r.prepTimeMinutes} min | {ptBR.cookTime} {r.cookTimeMinutes} min
            </p>
            <p>🍽 {r.servings} porções</p>
            <p>🔥 {r.caloriesPerServing} kcal</p>
            <p>⭐ {r.rating}</p>
            <p>🎯 {r.difficulty}</p>
          </div>
        ))}
      </div>

      <div className="pagination">
        <button onClick={handlePrev} disabled={skip === 0}>
          {ptBR.previous}
        </button>
        <span>
          {ptBR.page} {Math.floor(skip / limit) + 1} {ptBR.of} {Math.ceil(total / limit)}
        </span>
        <button onClick={handleNext} disabled={skip + limit >= total}>
          {ptBR.next}
        </button>
      </div>
    </div>
  );
}
