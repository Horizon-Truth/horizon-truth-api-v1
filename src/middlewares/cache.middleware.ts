// import { Request, Response, NextFunction } from 'express';


// // const cache = new NodeCache();

// // Extend Response type to allow `sendResponse`
// interface CustomResponse extends Response {
//   sendResponse?: (body?: any) => Response;
// }

// export function cacheMiddleware(duration: number) {
//   return (req: Request, res: CustomResponse, next: NextFunction): void => {
//     const key = req.originalUrl;
//     const cachedResponse = cache.get(key);

//     if (cachedResponse) {
//       res.json(cachedResponse); // Send cached response
//       return; // Stop further execution
//     }

//     // Store the original send function
//     res.sendResponse = res.send.bind(res);

//     // Override send method to cache the response
//     res.send = function (this: Response, body: any): Response {
//       cache.set(key, body, duration);
//       return res.sendResponse!(body); // Call the original send method
//     } as (body?: any) => Response; // Assert the type of the new send method

//     next(); // Proceed to the next middleware
//   };
// }
