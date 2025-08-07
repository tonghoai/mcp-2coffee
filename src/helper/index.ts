async function searchArticle(query: string) {
  const response = await fetch(`https://2coffee.dev/api/articles/search?query=${query}&type=keyword`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });

  const data = await response.json();
  return data.articles;
}

export { searchArticle };