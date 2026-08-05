exports.handler = async function (event, context) {
  const query = event.queryStringParameters.q;
  const days = event.queryStringParameters.days || '7';
  const type = event.queryStringParameters.type || 'forecast';
  const API_KEY = process.env.WEATHER_API_KEY;

  if (!query) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'Query parameter "q" is required.' }),
    };
  }

  const endpoint = type === 'search' ? 'search.json' : 'forecast.json';
  const url = `https://api.weatherapi.com/v1/${endpoint}?key=${API_KEY}&q=${encodeURIComponent(query)}&days=${days}&aqi=yes&alerts=no`;

  try {
    const response = await fetch(url);
    const data = await response.json();

    return {
      statusCode: response.status,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    };
  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Failed to fetch weather data.' }),
    };
  }
};